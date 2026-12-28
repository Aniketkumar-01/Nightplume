import runpy
import unittest
from pathlib import Path
from datetime import datetime

f=runpy.run_path(str(Path(__file__).resolve().parents[1]/"scripts/refresh.py"))
class Parsing(unittest.TestCase):
    def test_year_and_stated_times(self):
        dates=f['dates']
        point=datetime.fromisoformat("2026-12-23T11:00:00+08:00")
        self.assertEqual(dates('Dec 23 (after update) – Feb 3, 05:59 (UTC+8)',point)['end'],'2027-02-02T22:00Z')
        self.assertEqual(dates('December 28, 05:00 – January 11, 04:59 (server time)',point)['end'],'2027-01-11T05:00')
        self.assertIsNone(dates("Jan 1 – Feb 1",point))
    def test_paid_and_unpriced(self):
        body="""● Maintenance Period: Dec 23, 2026, 06:00 – 11:00 (UTC+8)
● Maintenance Compensation: Annulith x300
● "Free" Login Event
Duration: Dec 23 (after update) – Feb 3, 05:59 (UTC+8)
Details: Log in for Solid Dice x10.
● "Special" Limited-Time Event
Duration: Dec 23 (after update) – Feb 3, 05:59 (UTC+8)
Details: Purchase a pack for Annulith x800.
● "Purchase" Web Top-Up Event
Duration: Dec 23 (after update) – Feb 3, 05:59 (UTC+8)
Details: Win Annulith x9999."""
        result=f['parse_notice']('Version 1.6 Update Notice',body,'url')
        self.assertEqual([r.get("a") for r in result["rows"]],[300,None,None])
        self.assertEqual(result['rows'][1]['d'],10)
    def test_preserve_last_good_feed(self):
        with self.assertRaises(ValueError):
            f['build']([], "", {})

if __name__=="__main__":unittest.main()
