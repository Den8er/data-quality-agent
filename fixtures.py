"""Build synthetic application and reporting snapshots for the public lab."""
from pathlib import Path
import sqlite3

def build(case):
    target = Path(__file__).parent / "docs" / f"{case}.sqlite"
    db = sqlite3.connect(target)
    with db:
        db.executescript("""
        DROP TABLE IF EXISTS applications;
        DROP TABLE IF EXISTS reported;
        CREATE TABLE applications(id INTEGER PRIMARY KEY, period TEXT, channel TEXT, decision TEXT);
        CREATE TABLE reported(id INTEGER PRIMARY KEY, approved INTEGER);
        """)
        for period in ("baseline", "current"):
            for i in range(100):
                key = i + (101 if period == "current" else 1)
                channel = "web" if i < 50 else "mobile"
                cutoff = 13 if case == "channel" and period == "current" and channel == "web" else 21
                approved = i % 50 < cutoff
                absent = period == "current" and channel == "web" and (15 if case == "partial" else 7) <= i < 21
                decision = "unknown" if case == "partial" and absent else ("approved" if approved else "declined")
                db.execute("INSERT INTO applications VALUES(?,?,?,?)", (key, period, channel, decision))
                if not (case in ("lag", "partial") and absent):
                    db.execute("INSERT INTO reported VALUES(?,?)", (key, int(approved)))
    db.close()

if __name__ == "__main__":
    for case in ("lag", "channel", "partial"):
        build(case)
