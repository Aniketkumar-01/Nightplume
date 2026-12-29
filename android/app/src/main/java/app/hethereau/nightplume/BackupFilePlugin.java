package app.hethereau.nightplume;

import android.net.Uri;
import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.contract.ActivityResultContracts;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.IOException;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

@CapacitorPlugin(name = "BackupFile")
public class BackupFilePlugin extends Plugin {
    private ActivityResultLauncher<String> createDocument;
    private PluginCall pending;

    @Override
    public void load() {
        // Only the filename travels through the picker. Keep the JSON out of
        // the Activity's saved-instance Bundle, which can be size limited.
        createDocument = bridge.registerForActivityResult(
            new ActivityResultContracts.CreateDocument("application/json"), this::writeDocument
        );
    }

    @PluginMethod
    public void save(PluginCall call) {
        final String name = call.getString("name");
        if (name == null || !name.matches("Nightplume-[0-9TZ-]+\\.json") || call.getString("text") == null) {
            call.reject("Invalid backup");
            return;
        }
        getActivity().runOnUiThread(() -> {
            if (pending != null) {
                call.reject("A file picker is already open");
                return;
            }
            pending = call;
            try {
                createDocument.launch(name);
            } catch (RuntimeException error) {
                pending = null;
                call.reject("Could not open the file picker", error);
            }
        });
    }

    private void writeDocument(Uri uri) {
        final PluginCall call = pending;
        pending = null;
        if (call == null) return;
        if (uri == null) {
            call.resolve(new JSObject().put("saved", false));
            return;
        }
        // Write only to the document the user selected. No storage permission.
        execute(() -> {
            try (OutputStream out = getContext().getContentResolver().openOutputStream(uri, "wt")) {
                if (out == null) throw new IOException("File unavailable");
                out.write(call.getString("text").getBytes(StandardCharsets.UTF_8));
            } catch (IOException | RuntimeException error) {
                call.reject("Could not write backup", error);
                return;
            }
            call.resolve(new JSObject().put("saved", true));
        });
    }
}
