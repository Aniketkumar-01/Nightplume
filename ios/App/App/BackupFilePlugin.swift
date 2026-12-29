import Capacitor
import UIKit

final class NightplumeViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(BackupFilePlugin())
    }
}

@objc(BackupFilePlugin)
final class BackupFilePlugin: CAPPlugin, CAPBridgedPlugin, UIDocumentPickerDelegate {
    let identifier = "BackupFilePlugin"
    let jsName = "BackupFile"
    let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "save", returnType: CAPPluginReturnPromise)
    ]

    private var pending: CAPPluginCall?
    private var staging: URL?

    @objc func save(_ call: CAPPluginCall) {
        guard let name = call.getString("name"),
              name.range(of: #"^Nightplume-[0-9TZ-]+\.json$"#, options: .regularExpression) != nil,
              let text = call.getString("text") else {
            call.reject("Invalid backup")
            return
        }
        DispatchQueue.main.async {
            guard self.pending == nil, let host = self.bridge?.viewController,
                  host.presentedViewController == nil else {
                call.reject("File picker unavailable")
                return
            }
            let folder = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
            let file = folder.appendingPathComponent(name)
            do {
                try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
                try Data(text.utf8).write(to: file, options: [.atomic, .completeFileProtection])
            } catch {
                try? FileManager.default.removeItem(at: folder)
                call.reject("Could not prepare backup")
                return
            }
            self.pending = call
            self.staging = folder
            let picker = UIDocumentPickerViewController(forExporting: [file], asCopy: true)
            picker.delegate = self
            picker.modalPresentationStyle = .fullScreen
            host.present(picker, animated: true)
        }
    }

    private func finish(_ saved: Bool) {
        if let folder = staging { try? FileManager.default.removeItem(at: folder) }
        staging = nil
        let call = pending
        pending = nil
        call?.resolve(["saved": saved])
    }

    func documentPickerWasCancelled(_ controller: UIDocumentPickerViewController) {
        finish(false)
    }

    func documentPicker(_ controller: UIDocumentPickerViewController, didPickDocumentsAt urls: [URL]) {
        finish(!urls.isEmpty)
    }
}
