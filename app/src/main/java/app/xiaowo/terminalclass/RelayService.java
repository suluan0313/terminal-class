package app.xiaowo.terminalclass;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.os.Build;
import android.os.IBinder;

import java.io.File;

/**
 * 让内置中转站在后台一直开着。
 * 安卓只允许带常驻通知的服务长期在后台运行，所以开启后通知栏会有一条提示。
 */
public class RelayService extends Service {
    private static final String CHANNEL = "relay";
    private static volatile RelayCore core;

    static File dataDir(Context c) {
        return new File(c.getFilesDir(), "relay");
    }

    /** 中转站没在跑就把它跑起来。端口被占用之类的问题会在这里抛出来。 */
    static synchronized RelayCore ensureCore(Context c) throws Exception {
        if (core != null && core.isRunning()) return core;
        RelayCore r = new RelayCore(dataDir(c), RelayCore.DEFAULT_PORT);
        r.start();
        core = r;
        return r;
    }

    static synchronized void stopCore() {
        if (core != null) core.stop();
        core = null;
    }

    static boolean isRunning() {
        RelayCore r = core;
        return r != null && r.isRunning();
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        Notification n = notification();
        if (Build.VERSION.SDK_INT >= 29) startForeground(1, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_DATA_SYNC);
        else startForeground(1, n);
        try {
            ensureCore(getApplicationContext());
        } catch (Exception e) {
            stopSelf();
        }
        return START_STICKY;
    }

    @Override
    public void onDestroy() {
        stopCore();
        super.onDestroy();
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    private Notification notification() {
        NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm != null && nm.getNotificationChannel(CHANNEL) == null) {
            NotificationChannel ch = new NotificationChannel(CHANNEL, "中转站", NotificationManager.IMPORTANCE_LOW);
            ch.setDescription("中转站在后台运行时显示");
            nm.createNotificationChannel(ch);
        }
        PendingIntent open = PendingIntent.getActivity(this, 0, new Intent(this, MainActivity.class), PendingIntent.FLAG_IMMUTABLE);
        return new Notification.Builder(this, CHANNEL)
                .setContentTitle("终端小课")
                .setContentText("中转站正在运行，别的 AI 可以连进来看学习情况")
                .setSmallIcon(R.drawable.ic_launcher_foreground)
                .setContentIntent(open)
                .setOngoing(true)
                .build();
    }
}
