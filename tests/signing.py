import runpy
from pathlib import Path
import unittest
from dataclasses import replace

signing = runpy.run_path(str(Path(__file__).parents[1] / "scripts/verify-update.py"))
verify = signing["verify"]
first = signing["Apk"]("app.hethereau.nightplume.global", 3, "0.2.1", "key-A")
second = replace(first, code=4, version="0.2.2")


class SigningTests(unittest.TestCase):
    def test_bootstrap_and_update(self):
        verify(first, "0.2.1", [])
        verify(second, "0.2.2", [first])

    def test_incompatible_changes(self):
        for changes in [dict(certificate="key-B"), dict(code=3), dict(code=2),
                        dict(package="app.hethereau.nightplume"), dict(version="0.3.0")]:
            with self.subTest(changes=changes), self.assertRaises(ValueError):
                verify(replace(second, **changes), "0.2.2", [first])

    def test_sdk_certificate_output(self):
        for prefix in ["Signer #1", "V3.0 Signer:"]:
            line = prefix + " certificate SHA-256 digest: " + "ab" * 32
            self.assertEqual(signing["signer"](line), "ab" * 32)
            with self.assertRaises(ValueError):
                signing["signer"](line + "\n" + line)
            with self.assertRaises(ValueError):
                signing["signer"]("CN=Android Debug\n" + line)

    def test_missing_history(self):
        with self.assertRaises(ValueError):
            verify(second, "0.2.2", [])


if __name__ == "__main__":
    unittest.main()
