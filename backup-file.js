import { Capacitor, registerPlugin } from "@capacitor/core";
import { BackupError } from "./backup.js";

const nativeFile = registerPlugin("BackupFile");

export async function saveBackupFile({ name, text }) {
  if (Capacitor.isNativePlatform()) {
    try {
      const { saved } = await nativeFile.save({ name, text });
      return saved ? "Backup saved." : "Export canceled.";
    } catch {
      throw new BackupError("Couldn’t save the file. Try a different folder.");
    }
  }

  // The regular browser build has a download manager. The native WebViews
  // use their system file pickers instead of relying on blob downloads.
  const url = URL.createObjectURL(new Blob([text], { type: "application/json" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.append(link);
  try {
    link.click();
  } finally {
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }
  return "Backup download started. Check your downloads before uninstalling.";
}
