// 云存档：Play 游戏服务 v2 的「已保存的游戏」（Saved Games，docs/04 第 6 节）。v2 打开游戏时自动登录，没有登录按钮；
// 玩家没有 Play 游戏账号、没登上时什么也不做，这时还有系统的自动备份（AndroidManifest 的 allowBackup）。
// game.json 的 android.playGamesProjectId 空着时用 cloud/off 里的空实现、不带 SDK（app/build.gradle 的 GAME_CLOUD）。
//
// 整份存档存在一个叫 save 的存档槽里，进度（关卡）写进槽的 progressValue：
// - 两台设备各自改过、云端起冲突时自己解（RESOLUTION_POLICY_MANUAL）：两份都先交给脚本（脚本挑好的那份、
//   另一份里有而这份不知道的充值并过来，Iap.carry；并过的会再推上来），云端留进度大的那份。不用 HIGHEST_PROGRESS：
//   那样 Play 游戏服务自己扔掉进度小的那份，里面要是有一笔充值，脚本就再也看不到了（#47）；
// - 上传前先看云端那份，比这次的好就不覆盖，把云端那份交给脚本（重装后刚开局写的第 1 关不会冲掉云端的进度）。
// - 解冲突以前，云端要扔掉的那份先存进本机（SharedPreferences 的 inbox，同步写完再解；读不出、写不进就不解，留着下回）：脚本还没来得及把里面的充值并进本机存档
//   就退出了，下次打开（game.cloudload）照样再交给脚本一次（#61）。脚本认单号，同一份交几次都只并一次；存 30 天、最多 4 份。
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

final class GameCloud {
    private static final String TAG = "GameCloud";
    private static final String SLOT = "save";
    private static final long DEBOUNCE_MS = 10_000;
    private static final long RETRY_MS = 60_000;
    /** 一次开槽最多解几回冲突（解完又冒出新的冲突就再解，防止死循环） */
    private static final int MAX_RESOLVE = 5;
    /** 解冲突扔掉的那份在本机留多久、最多留几份 */
    private static final String PREFS = "game_cloud";
    private static final String INBOX = "inbox";
    private static final long KEEP_MS = 30L * 24 * 3600 * 1000;
    private static final int KEEP_MAX = 4;

    private static Activity activity;
    /** 查过登录了没有（查完之前来的上传先攒着） */
    private static boolean checked;
    private static boolean signedIn;
    /** 正在开存档槽（读或写），同一时间只做一件 */
    private static boolean busy;
    /** 等着上传的最新一份 */
    private static String pending;
    private static long pendingProgress;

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
    static void save(String data, long progress) {
        if (data == null || data.isEmpty()) return;
        if (checked && !signedIn) return;
        pending = data;
        pendingProgress = progress;
        handler.removeCallbacks(flushTask);
        handler.postDelayed(flushTask, DEBOUNCE_MS);
    }

    /** 马上传攒着的那份（切到后台时 AppActivity.onPause 调） */
    static void flush() {
        handler.removeCallbacks(flushTask);
        if (!signedIn || busy || pending == null) return;
        final String data = pending;
        final long progress = pendingProgress;
        pending = null;
        busy = true;
        openSlot(new Opened() {
            @Override
            public void ok(Snapshot snap) {
                // 云端那份更好：不覆盖，交给脚本挑
                if (cloudBetter(snap, data, progress)) {
                    sendContents(snap);
                    client().discardAndClose(snap).addOnCompleteListener(d -> done());
                    return;
                }
                if (!snap.getSnapshotContents().writeBytes(data.getBytes(StandardCharsets.UTF_8))) {
                    client().discardAndClose(snap);
                    requeue(data, progress);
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
                        requeue(data, progress);
                    }
                });
            }

            @Override
            public void fail(Exception e) {
                Log.w(TAG, "开云存档失败，稍后再传", e);
                requeue(data, progress);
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
        sendContents(server);
        sendContents(other);
        Snapshot keep = better(other, server) ? other : server;
        // 扔掉的那份先存进本机再解：脚本并好、写进本机存档以前退出，下次打开还能再并（#61）。
        // 读不出来或本机没写进去就不解，冲突留在云端，下回开槽再来（解了那份就再也拿不回来）
        try {
            if (!stash(contents(keep == server ? other : server))) {
                cb.fail(new IOException("本机没存下要扔掉的那份，先不解冲突"));
                return;
            }
        } catch (IOException e) {
            cb.fail(e);
            return;
        }
        client().resolveConflict(c.getConflictId(), keep).addOnCompleteListener(n -> opened(n, cb, round + 1));
    }

    /** a 是不是比 b 好：关卡大的好，一样大后存的好（和 cloudBetter、脚本的 PlayerData.compareCloud 同一个规则） */
    private static boolean better(Snapshot a, Snapshot b) {
        long pa = a.getMetadata().getProgressValue();
        long pb = b.getMetadata().getProgressValue();
        if (pa != pb) return pa > pb;
        try {
            return savedAt(contents(a)) > savedAt(contents(b));
        } catch (IOException e) {
            return false;
        }
    }

    /** 这次没传成：没有更新的一份等着就放回去，一分钟后再试 */
    private static void requeue(String data, long progress) {
        busy = false;
        if (pending == null) {
            pending = data;
            pendingProgress = progress;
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
     * 云端那份是不是比要传的这份好：关卡大的好（progressValue，没写过是 -1），关卡一样后存的好
     * （和脚本的 PlayerData.compareCloud 同一个规则；只比关卡的话，同一关时旧设备的旧档会冲掉后存的那份）
     */
    private static boolean cloudBetter(Snapshot snap, String data, long progress) {
        long cloud = snap.getMetadata().getProgressValue();
        if (cloud != progress) return cloud > progress;
        try {
            return savedAt(contents(snap)) > savedAt(data);
        } catch (IOException e) {
            Log.w(TAG, "读云存档内容失败", e);
            return false;
        }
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

    /** 解冲突扔掉的那份存进本机（同步写完才返回）；没写进去返回 false。空的那份不用存，算存好了 */
    private static boolean stash(String text) {
        if (text == null || text.isEmpty()) return true;
        SharedPreferences prefs = activity.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        JSONArray kept = inbox(prefs);
        JSONArray out = new JSONArray();
        // 留最新的几份：先把旧的里面最后几份放进来，再放这一份
        for (int i = Math.max(0, kept.length() - (KEEP_MAX - 1)); i < kept.length(); i++) out.put(kept.optJSONObject(i));
        try {
            out.put(new JSONObject().put("t", System.currentTimeMillis()).put("data", text));
        } catch (JSONException e) {
            Log.w(TAG, "要扔掉的那份装不进本机留存", e);
            return false;
        }
        if (!prefs.edit().putString(INBOX, out.toString()).commit()) {
            Log.w(TAG, "本机留存写不进去");
            return false;
        }
        return true;
    }

    /** 本机留着的几份（过期的不要） */
    private static JSONArray inbox(SharedPreferences prefs) {
        JSONArray out = new JSONArray();
        try {
            JSONArray all = new JSONArray(prefs.getString(INBOX, "[]"));
            long now = System.currentTimeMillis();
            for (int i = 0; i < all.length(); i++) {
                JSONObject it = all.optJSONObject(i);
                if (it != null && now - it.optLong("t", 0) < KEEP_MS && !it.optString("data", "").isEmpty()) out.put(it);
            }
        } catch (JSONException e) {
            Log.w(TAG, "本机留着的云存档读不出来", e);
        }
        return out;
    }

    /** 本机留着的几份再交给脚本一次（不管登没登上 Play 游戏） */
    private static void resendInbox() {
        SharedPreferences prefs = activity.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        JSONArray kept = inbox(prefs);
        prefs.edit().putString(INBOX, kept.toString()).apply();
        for (int i = 0; i < kept.length(); i++) {
            try {
                JSONObject msg = new JSONObject();
                msg.put("data", kept.getJSONObject(i).getString("data"));
                GameBridge.send("game.cloud", msg.toString());
            } catch (JSONException e) {
                Log.w(TAG, "本机留着的云存档读不出来", e);
            }
        }
    }

    private static void sendContents(Snapshot snap) {
        try {
            String text = contents(snap);
            if (text.isEmpty()) return;
            JSONObject msg = new JSONObject();
            msg.put("data", text);
            GameBridge.send("game.cloud", msg.toString());
        } catch (IOException | JSONException e) {
            Log.w(TAG, "读云存档内容失败", e);
        }
    }
}
