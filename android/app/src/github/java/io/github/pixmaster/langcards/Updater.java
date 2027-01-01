package io.github.pixmaster.langcards;

import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.net.Uri;
import androidx.core.content.FileProvider;
import androidx.core.content.pm.PackageInfoCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;

/**
 * Downloads a new version and opens the installer of the system, which asks the user. The installer itself refuses an APK
 * that is signed with another key. Which version is the newest is found out in src/lib/updates.js.
 */
@CapacitorPlugin(name = "Updater")
public class Updater extends Plugin {

    private File apk; // stays until it is installed: after "Cancel" it is not downloaded again
    private File unfinished;

    @Override
    public void load() {
        apk = new File(getContext().getCacheDir(), "update.apk");
        unfinished = new File(getContext().getCacheDir(), "update.apk.part");
        unfinished.delete();
        if (apk.exists() && !isUpdate(readApk())) {
            apk.delete();
        }
    }

    /** Takes `version` and `url`, sends "progress" with `percent`, and is done when the installer is open. */
    @PluginMethod
    public void install(PluginCall call) {
        String version = call.getString("version");
        String url = call.getString("url");

        // Not in the thread of the plugins: the others, such as "Back", would wait for the end of the download.
        new Thread(() -> {
            try {
                PackageInfo downloaded = readApk();

                if (downloaded == null || !version.equals(downloaded.versionName)) {
                    download(url);
                }
                if (!isUpdate(readApk())) {
                    apk.delete();
                    throw new IOException("The file is not a newer version of this app");
                }
                openInstaller();
                call.resolve();
            } catch (Exception error) {
                call.reject(error.getMessage(), error);
            }
        }).start();
    }

    /** Null when there is no file or it is damaged. */
    private PackageInfo readApk() {
        return getContext().getPackageManager().getPackageArchiveInfo(apk.getPath(), 0);
    }

    private boolean isUpdate(PackageInfo info) {
        try {
            PackageInfo installed = getContext().getPackageManager().getPackageInfo(getContext().getPackageName(), 0);

            return info != null &&
                info.packageName.equals(installed.packageName) &&
                PackageInfoCompat.getLongVersionCode(info) > PackageInfoCompat.getLongVersionCode(installed);
        } catch (PackageManager.NameNotFoundException error) {
            throw new IllegalStateException(error); // the app itself is always there
        }
    }

    private void download(String url) throws IOException {
        HttpURLConnection connection = (HttpURLConnection) new URL(url).openConnection();

        connection.setConnectTimeout(15_000);
        connection.setReadTimeout(30_000);
        connection.setRequestProperty("Accept-Encoding", "identity"); // otherwise the length is not known
        try {
            if (connection.getResponseCode() != HttpURLConnection.HTTP_OK) {
                throw new IOException("The server answered " + connection.getResponseCode());
            }
            save(connection.getInputStream(), connection.getContentLengthLong());
        } finally {
            connection.disconnect();
        }
        if (!unfinished.renameTo(apk)) {
            throw new IOException("The file could not be saved");
        }
    }

    private void save(InputStream from, long length) throws IOException {
        try (InputStream in = from; OutputStream out = new FileOutputStream(unfinished)) {
            byte[] buffer = new byte[64 * 1024];
            long done = 0;
            long shown = 0;

            for (int count = in.read(buffer); count != -1; count = in.read(buffer)) {
                out.write(buffer, 0, count);
                done += count;

                long percent = length > 0 ? (done * 100) / length : 0;

                if (percent != shown) {
                    shown = percent;
                    notifyListeners("progress", new JSObject().put("percent", percent));
                }
            }
        }
    }

    private void openInstaller() {
        Uri uri = FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", apk);

        getActivity().startActivity(
            new Intent(Intent.ACTION_VIEW)
                .setDataAndType(uri, "application/vnd.android.package-archive")
                .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        );
    }
}
