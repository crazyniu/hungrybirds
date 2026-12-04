// 云存档：Play 游戏服务 v2 的「已保存的游戏」（Saved Games，docs/04 第 6 节）。v2 打开游戏时自动登录，没有登录按钮；
// 玩家没有 Play 游戏账号、没登上时什么也不做，这时还有系统的自动备份（AndroidManifest 的 allowBackup）。
// game.json 的 android.playGamesProjectId 空着时用 cloud/off 里的空实现、不带 SDK（app/build.gradle 的 GAME_CLOUD）。
//
// 整份存档存在一个叫 save 的存档槽里，进度（关卡）写进槽的 progressValue：
// - 两台设备各自改过、云端起冲突时自己解（RESOLUTION_POLICY_MANUAL）：两份都先交给脚本（脚本挑好的那份、
//   另一份里有而这份不知道的充值并过来，Iap.carry；并过的会再推上来），云端留进度大的那份。不用 HIGHEST_PROGRESS：
//   那样 Play 游戏服务自己扔掉进度小的那份，里面要是有一笔充值，脚本就再也看不到了（#47）；
// - 上传前先看云端那份，比这次的好就不覆盖，把云端那份交给脚本（重装后刚开局写的第 1 关不会冲掉云端的进度）。
//   但云端那份一字不差是脚本给的 replace（脚本用不了、本机已经另存了的坏档）时照样覆盖，不然本机的备份一直传不上去（#61 复核）。
//   正文是空的照样覆盖；正文读不出来不覆盖、稍后再试；以后版本存的（version 大）不管关卡都不覆盖，解冲突也留它（#81 复验）。
// - 解冲突以前，云端要扔掉的那份先存进本机（SharedPreferences 的 inbox，同步写完再解；读不出、写不进就不解，留着下回）：脚本还没来得及把里面的充值并进本机存档
//   就退出了，下次打开（game.cloudload）照样再交给脚本一次（#61）。脚本认单号，同一份交几次都只并一次。
//   每份带 id 交给脚本，脚本写进本机存档以后回 game.cloudack 才删；不按份数、时间删。收件箱满了（KEEP_MAX 份都没回执）就先不解冲突，留在云端下回再来。
// 每次写存档都会叫一次 save，这里攒 10 秒再传一次；切到后台（onPause）马上传。
package com.cocos.game;

import android.app.Activity;
import android.content.Context;
import android.content.SharedPreferences;
import android.os.Handler;
import android.os.Looper;
import android.util.Log;

import com.google.android.gms.games.PlayGames;
import com.google.android.gms.games.PlayGamesSdk;
import com.google.android.gms.games.SnapshotsClient;
import com.google.android.gms.games.snapshot.Snapshot;
import com.google.android.gms.games.snapshot.SnapshotMetadataChange;
import com.google.android.gms.tasks.Task;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.UUID;

final class GameCloud {
    private static final String TAG = "GameCloud";
    private static final String SLOT = "save";
    private static final long DEBOUNCE_MS = 10_000;
    private static final long RETRY_MS = 60_000;
    /** 一次开槽最多解几回冲突（解完又冒出新的冲突就再解，防止死循环） */
    private static final int MAX_RESOLVE = 5;
    /** 解冲突扔掉、脚本还没回执的那几份最多留几份：满了就先不解冲突 */
    private static final String PREFS = "game_cloud";
    private static final String INBOX = "inbox";
    private static final int KEEP_MAX = 8;

    private static Activity activity;
    /** 查过登录了没有（查完之前来的上传先攒着） */
    private static boolean checked;
    private static boolean signedIn;
    /** 正在开存档槽（读或写），同一时间只做一件 */
    private static boolean busy;
    /** 等着上传的最新一份 */
    private static String pending;
    private static long pendingProgress;
    /** 等着上传的那份带的 replace：云端那份正好是它就照样覆盖 */
    private static String pendingReplace;

    private static final Handler handler = new Handler(Looper.getMainLooper());
    private static final Runnable flushTask = GameCloud::flush;

    private GameCloud() {}

    /** AppActivity.onCreate 里调 */
    static void init(Activity act) {
        activity = act;
        PlayGamesSdk.initialize(act);
    }

    private static SnapshotsClient client() {
        return PlayGames.getSnapshotsClient(activity);
    }

    /** game.cloudload：先把上次解冲突扔掉、还留在本机的几份交给脚本；再等自动登录的结果，登上了就读云端那份交给脚本，再把攒着的上传传掉 */
    static void load() {
        resendInbox();
        PlayGames.getGamesSignInClient(activity).isAuthenticated().addOnCompleteListener(t -> {
            checked = true;
            signedIn = t.isSuccessful() && t.getResult().isAuthenticated();
            if (!signedIn) {
                Log.i(TAG, "没登上 Play 游戏，不用云存档");
                pending = null;
                return;
            }
            busy = true;
            openSlot(new Opened() {
                @Override
                public void ok(Snapshot snap) {
                    sendContents(snap);
                    client().discardAndClose(snap).addOnCompleteListener(d -> done());
                }

                @Override
                public void fail(Exception e) {
                    Log.w(TAG, "读云存档失败", e);
                    done();
                }
            });
        });
    }

    /** game.cloudsave：攒着，10 秒内没有新的再传 */
    static void save(String data, long progress, String replace) {
        if (data == null || data.isEmpty()) return;
        if (checked && !signedIn) return;
        pending = data;
        pendingProgress = progress;
        pendingReplace = replace;
        handler.removeCallbacks(flushTask);
        handler.postDelayed(flushTask, DEBOUNCE_MS);
    }

    /** 马上传攒着的那份（切到后台时 AppActivity.onPause 调） */
    static void flush() {
        handler.removeCallbacks(flushTask);
        if (!signedIn || busy || pending == null) return;
        final String data = pending;
        final long progress = pendingProgress;
        final String replace = pendingReplace;
        pending = null;
        pendingReplace = null;
        busy = true;
        openSlot(new Opened() {
            @Override
            public void ok(Snapshot snap) {
                // 云端那份的正文读不出来：不知道里面是什么，不覆盖，稍后再试（#81 复验：读失败和坏档分开）
                String stored;
                try {
                    stored = contents(snap);
                } catch (IOException e) {
                    Log.w(TAG, "读云存档内容失败，先不覆盖", e);
                    client().discardAndClose(snap);
                    requeue(data, progress, replace);
                    return;
                }
                // 云端那份更好：不覆盖，交给脚本挑（脚本请换掉的那份除外；以后版本存的那份谁也不能换）
                if (cloudBetter(snap, stored, data, progress) && (newerVersion(stored, data) || !isReplace(stored, replace))) {
                    if (!stored.isEmpty()) send(stored, null);
                    client().discardAndClose(snap).addOnCompleteListener(d -> done());
                    return;
                }
                if (!snap.getSnapshotContents().writeBytes(data.getBytes(StandardCharsets.UTF_8))) {
                    client().discardAndClose(snap);
                    requeue(data, progress, replace);
                    return;
                }
                SnapshotMetadataChange change = new SnapshotMetadataChange.Builder()
                        .setProgressValue(progress)
                        .setDescription("Level " + progress)
                        .build();
                client().commitAndClose(snap, change).addOnCompleteListener(c -> {
                    if (c.isSuccessful()) done();
                    else {
                        Log.w(TAG, "上传云存档失败，稍后再传", c.getException());
                        requeue(data, progress, replace);
                    }
                });
            }

            @Override
            public void fail(Exception e) {
                Log.w(TAG, "开云存档失败，稍后再传", e);
                requeue(data, progress, replace);
            }
        });
    }

    private interface Opened {
        void ok(Snapshot snap);

        void fail(Exception e);
    }

    /** 开存档槽；有冲突就自己解完再交出去 */
    private static void openSlot(Opened cb) {
        client().open(SLOT, true, SnapshotsClient.RESOLUTION_POLICY_MANUAL).addOnCompleteListener(o -> opened(o, cb, 0));
    }

    /**
     * 开出来是冲突：云端那份、另一台设备的那份都先交给脚本（脚本挑好的那份，另一份里的充值并过来；并过的会再推上来），
     * 云端留进度大的那份（一样大留后存的），再接着开
     */
    private static void opened(Task<SnapshotsClient.DataOrConflict<Snapshot>> o, Opened cb, int round) {
        if (!o.isSuccessful()) {
            cb.fail(o.getException());
            return;
        }
        SnapshotsClient.DataOrConflict<Snapshot> r = o.getResult();
        if (!r.isConflict()) {
            cb.ok(r.getData());
            return;
        }
        SnapshotsClient.SnapshotConflict c = r.getConflict();
        if (c == null || round >= MAX_RESOLVE) {
            cb.fail(null);
            return;
        }
        Snapshot server = c.getSnapshot();
        Snapshot other = c.getConflictingSnapshot();
        Snapshot keep = better(other, server) ? other : server;
        Snapshot drop = keep == server ? other : server;
        sendContents(keep);
        // 扔掉的那份先存进本机再解：脚本并好、写进本机存档（回执）以前退出，下次打开还能再并（#61）。
        // 读不出来、本机没写进去、收件箱满了就不解，冲突留在云端，下回开槽再来（解了那份就再也拿不回来）
        String text;
        try {
            text = contents(drop);
        } catch (IOException e) {
            cb.fail(e);
            return;
        }
        String id = stash(text);
        if (id == null) {
            if (!text.isEmpty()) send(text, null);
            cb.fail(new IOException("本机没存下要扔掉的那份，先不解冲突"));
            return;
        }
        if (!text.isEmpty()) send(text, id);
        client().resolveConflict(c.getConflictId(), keep).addOnCompleteListener(n -> opened(n, cb, round + 1));
    }

    /**
     * a 是不是比 b 好：存档版本新的好（以后版本存的那份要留在云端，旧客户端读不了也不能丢，#81 复验）；
     * 版本一样关卡大的好，一样大后存的好（和 cloudBetter、脚本的 PlayerData.compareCloud 同一个规则）
     */
    private static boolean better(Snapshot a, Snapshot b) {
        String ta = null;
        String tb = null;
        try {
            ta = contents(a);
            tb = contents(b);
        } catch (IOException e) {
            Log.w(TAG, "读冲突的两份失败，只按关卡挑", e);
        }
        if (ta != null && tb != null && version(ta) != version(tb)) return version(ta) > version(tb);
        long pa = a.getMetadata().getProgressValue();
        long pb = b.getMetadata().getProgressValue();
        if (pa != pb) return pa > pb;
        if (ta == null || tb == null) return false;
        return savedAt(ta) > savedAt(tb);
    }

    /** 这次没传成：没有更新的一份等着就放回去，一分钟后再试 */
    private static void requeue(String data, long progress, String replace) {
        busy = false;
        if (pending == null) {
            pending = data;
            pendingProgress = progress;
            pendingReplace = replace;
        }
        handler.removeCallbacks(flushTask);
        handler.postDelayed(flushTask, RETRY_MS);
    }

    /** 一件做完：有攒着的就接着传 */
    private static void done() {
        busy = false;
        if (pending != null) {
            handler.removeCallbacks(flushTask);
            handler.postDelayed(flushTask, DEBOUNCE_MS);
        }
    }

    /**
     * 云端那份（正文 stored）是不是比要传的这份好：
     * - 正文是空的（读成功了、什么也没有）：没什么可丢的，不算好（#81 复验：不然元数据里的关卡大，就一直挡着）；
     * - 以后版本存的：算好，这个旧客户端不能盖掉它（#81 复验）；
     * - 关卡大的好（progressValue，没写过是 -1），关卡一样后存的好
     *   （和脚本的 PlayerData.compareCloud 同一个规则；只比关卡的话，同一关时旧设备的旧档会冲掉后存的那份）
     */
    private static boolean cloudBetter(Snapshot snap, String stored, String data, long progress) {
        if (stored.isEmpty()) return false;
        if (newerVersion(stored, data)) return true;
        long cloud = snap.getMetadata().getProgressValue();
        if (cloud != progress) return cloud > progress;
        return savedAt(stored) > savedAt(data);
    }

    /** 云端那份是不是以后版本存的（存档结构的 version 比要传的这份大） */
    private static boolean newerVersion(String stored, String data) {
        return version(stored) > version(data);
    }

    /** 存档结构的版本（version）：读不出来算 0 */
    private static long version(String text) {
        try {
            return text.isEmpty() ? 0 : new JSONObject(text).optLong("version", 0);
        } catch (JSONException e) {
            return 0;
        }
    }

    /** 云端那份是不是一字不差就是脚本请换掉的那份 */
    private static boolean isReplace(String stored, String replace) {
        return replace != null && !replace.isEmpty() && replace.equals(stored);
    }

    /** 存档里记的存的时刻（毫秒）：读不出来算 0 */
    private static long savedAt(String text) {
        try {
            return text.isEmpty() ? 0 : new JSONObject(text).optLong("savedAt", 0);
        } catch (JSONException e) {
            return 0;
        }
    }

    private static String contents(Snapshot snap) throws IOException {
        byte[] bytes = snap.getSnapshotContents().readFully();
        return bytes == null ? "" : new String(bytes, StandardCharsets.UTF_8);
    }

    /**
     * 解冲突扔掉的那份存进本机收件箱（同步写完才返回），返回它的 id；没写进去、收件箱满了返回 null。
     * 空的那份不用存，返回 ""（算存好了，不用交给脚本）。已经有一模一样的一份就返回它的 id。不挤掉别的：没回执的每一份都可能有一笔充值
     */
    private static String stash(String text) {
        if (text == null || text.isEmpty()) return "";
        SharedPreferences prefs = activity.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        JSONArray kept = inbox(prefs);
        // 同一份（解冲突没成、下回又交来一样的）用原来那格和 id，不另占一格（#61 复核：一份就能占满收件箱）
        for (int i = 0; i < kept.length(); i++) {
            JSONObject it = kept.optJSONObject(i);
            if (it == null || !text.equals(it.optString("data", ""))) continue;
            // 旧版本存的没有 id、刚补上的：写回去，回执才对得上
            if (!kept.toString().equals(prefs.getString(INBOX, "[]")) && !prefs.edit().putString(INBOX, kept.toString()).commit()) {
                Log.w(TAG, "本机留存写不进去");
                return null;
            }
            return it.optString("id", "");
        }
        if (kept.length() >= KEEP_MAX) {
            Log.w(TAG, "本机收件箱满了（" + kept.length() + " 份没回执），先不解冲突");
            return null;
        }
        String id = UUID.randomUUID().toString();
        try {
            kept.put(new JSONObject().put("id", id).put("t", System.currentTimeMillis()).put("data", text));
        } catch (JSONException e) {
            Log.w(TAG, "要扔掉的那份装不进本机留存", e);
            return null;
        }
        if (!prefs.edit().putString(INBOX, kept.toString()).commit()) {
            Log.w(TAG, "本机留存写不进去");
            return null;
        }
        return id;
    }

    /** 本机收件箱里的几份。以前的版本存的没有 id（也按 30 天删过），读的时候补上 */
    private static JSONArray inbox(SharedPreferences prefs) {
        JSONArray out = new JSONArray();
        try {
            JSONArray all = new JSONArray(prefs.getString(INBOX, "[]"));
            for (int i = 0; i < all.length(); i++) {
                JSONObject it = all.optJSONObject(i);
                if (it == null || it.optString("data", "").isEmpty()) continue;
                if (it.optString("id", "").isEmpty()) it.put("id", UUID.randomUUID().toString());
                out.put(it);
            }
        } catch (JSONException e) {
            Log.w(TAG, "本机留着的云存档读不出来", e);
        }
        return out;
    }

    /** game.cloudack：脚本把这一份并好、写进本机存档了，从收件箱删掉 */
    static void ack(String id) {
        if (id == null || id.isEmpty()) return;
        SharedPreferences prefs = activity.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        JSONArray kept = inbox(prefs);
        JSONArray out = new JSONArray();
        for (int i = 0; i < kept.length(); i++) {
            JSONObject it = kept.optJSONObject(i);
            if (it != null && !id.equals(it.optString("id", ""))) out.put(it);
        }
        if (out.length() == kept.length()) return;
        if (!prefs.edit().putString(INBOX, out.toString()).commit()) Log.w(TAG, "收件箱删不掉回执过的那份，下次打开再交一次");
    }

    /** 本机留着的几份再交给脚本一次，带上 id（不管登没登上 Play 游戏）。补过 id 的先写回去，回执才对得上 */
    private static void resendInbox() {
        SharedPreferences prefs = activity.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        JSONArray kept = inbox(prefs);
        if (!kept.toString().equals(prefs.getString(INBOX, "[]"))) prefs.edit().putString(INBOX, kept.toString()).commit();
        for (int i = 0; i < kept.length(); i++) {
            JSONObject it = kept.optJSONObject(i);
            if (it != null) send(it.optString("data", ""), it.optString("id", ""));
        }
    }

    private static void sendContents(Snapshot snap) {
        try {
            String text = contents(snap);
            if (!text.isEmpty()) send(text, null);
        } catch (IOException e) {
            Log.w(TAG, "读云存档内容失败", e);
        }
    }

    /** 交给脚本（game.cloud）：id 是收件箱里那份的，脚本写好本机存档后回执 */
    private static void send(String text, String id) {
        if (text == null || text.isEmpty()) return;
        try {
            JSONObject msg = new JSONObject();
            msg.put("data", text);
            if (id != null && !id.isEmpty()) msg.put("id", id);
            GameBridge.send("game.cloud", msg.toString());
        } catch (JSONException e) {
            Log.w(TAG, "交给脚本的云存档装不进 JSON", e);
        }
    }
}
