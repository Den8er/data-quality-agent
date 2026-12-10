"""Run a tool-calling investigation over a read-only synthetic SQLite snapshot."""
import argparse
import json
import os
from pathlib import Path
import sqlite3
import urllib.request

CHECKS = {
    "metric": "SELECT period,COUNT(*) AS total,SUM(COALESCE(approved,0)) AS approvals FROM applications LEFT JOIN reported USING(id) GROUP BY period",
    "coverage": "SELECT period,decision,COUNT(*) AS missing FROM applications LEFT JOIN reported USING(id) WHERE reported.id IS NULL GROUP BY period,decision",
    "channels": "SELECT channel,period,decision,COUNT(*) AS n FROM applications GROUP BY channel,period,decision",
    "missing_rows": "SELECT applications.* FROM applications LEFT JOIN reported USING(id) WHERE reported.id IS NULL ORDER BY applications.id",
}
def investigate(case, model):
    database = Path(__file__).parent / "docs" / f"{case}.sqlite"
    connection = sqlite3.connect(database.resolve().as_uri() + "?mode=ro", uri=True)
    connection.row_factory = sqlite3.Row
    messages = [{"role":"system","content":"Investigate the change in reported approval rate. Choose tools based on evidence. Cite check names and counts. Distinguish missing decisions from declines. Use the user's language."},
                {"role":"user","content":"Почему изменилась доля одобренных заявок?"}]
    tools = [{"type":"function","function":{"name":name,"description":sql,"parameters":{"type":"object","properties":{},"additionalProperties":False}}} for name,sql in CHECKS.items()]
    try:
        for _ in range(8):
            body = {"model":model,"messages":messages,"tools":tools,"tool_choice":"required" if len(messages)==2 else "auto"}
            request = urllib.request.Request("https://api.openai.com/v1/chat/completions",data=json.dumps(body).encode(),headers={"Authorization":"Bearer "+os.environ["OPENAI_API_KEY"],"Content-Type":"application/json"})
            with urllib.request.urlopen(request,timeout=60) as response:
                message=json.load(response)["choices"][0]["message"]
            messages.append(message)
            if not message.get("tool_calls"):
                return message["content"]
            for call in message["tool_calls"]:
                name=call["function"]["name"]
                sql=CHECKS[name]
                rows=[dict(row) for row in connection.execute(sql)]
                evidence=json.dumps({"sql":sql,"rows":rows},ensure_ascii=False)
                print(name,evidence)
                messages.append({"role":"tool","tool_call_id":call["id"],"content":evidence})
        raise RuntimeError("Investigation exceeded eight model turns")
    finally:
        connection.close()

if __name__=="__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("case",choices=["lag","channel","partial"])
    parser.add_argument("--model",default="gpt-4.1-mini")
    args=parser.parse_args()
    print(investigate(args.case,args.model))
