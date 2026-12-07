import json
import os
import sys
import urllib.request
import urllib.error
import base64
from datetime import datetime

CONFIG_PATH = os.path.join(os.path.dirname(__file__), "config.json")
DATA_PATH = os.path.join(os.path.dirname(__file__), "data.json")

def get_pat():
    if os.environ.get("AZURE_DEVOPS_PAT"):
        return os.environ.get("AZURE_DEVOPS_PAT").strip()
    if os.path.exists(CONFIG_PATH):
        try:
            with open(CONFIG_PATH, "r", encoding="utf-8") as f:
                cfg = json.load(f)
                return cfg.get("pat", "").strip()
        except Exception:
            pass
    return None

def fetch_azure_devops(pat=None):
    pat = pat or get_pat()
    if not pat:
        return {"success": False, "error": "No PAT configured. Please provide an Azure DevOps Personal Access Token."}

    auth_header = "Basic " + base64.b64encode(f":{pat}".encode("utf-8")).decode("utf-8")
    headers = {
        "Authorization": auth_header,
        "Content-Type": "application/json"
    }

    def run_wiql(iteration_path):
        query = {
            "query": f"SELECT [System.Id] FROM WorkItems WHERE [System.TeamProject] = 'IndiCentral' AND [System.IterationPath] UNDER '{iteration_path}'"
        }
        url = "https://indilogic.visualstudio.com/IndiCentral/_apis/wit/wiql?api-version=7.0"
        req = urllib.request.Request(url, data=json.dumps(query).encode("utf-8"), headers=headers, method="POST")
        with urllib.request.urlopen(req, timeout=30) as resp:
            data = json.loads(resp.read().decode("utf-8"))
            return [w["id"] for w in data.get("workItems", [])]

    def get_details(ids):
        if not ids:
            return []
        items = []
        for i in range(0, len(ids), 200):
            batch = ids[i:i+200]
            ids_str = ",".join(str(x) for x in batch)
            fields = "System.Id,System.Title,System.WorkItemType,System.State,System.IterationPath,System.AssignedTo,Microsoft.VSTS.Common.Severity,Microsoft.VSTS.Common.Priority,System.CreatedDate"
            url = f"https://indilogic.visualstudio.com/IndiCentral/_apis/wit/workitems?ids={ids_str}&fields={fields}&api-version=7.0"
            req = urllib.request.Request(url, headers=headers, method="GET")
            with urllib.request.urlopen(req, timeout=30) as resp:
                data = json.loads(resp.read().decode("utf-8"))
                for raw_item in data.get("value", []):
                    f = raw_item.get("fields", {})
                    items.append({
                        "id": raw_item.get("id"),
                        "title": f.get("System.Title", "Untitled"),
                        "type": f.get("System.WorkItemType", "Unknown"),
                        "state": f.get("System.State", "Unknown"),
                        "iteration": f.get("System.IterationPath", ""),
                        "assignedTo": f.get("System.AssignedTo", {}).get("displayName", "Unassigned") if isinstance(f.get("System.AssignedTo"), dict) else (f.get("System.AssignedTo") or "Unassigned"),
                        "severity": f.get("Microsoft.VSTS.Common.Severity", "-"),
                        "priority": f.get("Microsoft.VSTS.Common.Priority", "-"),
                        "createdDate": f.get("System.CreatedDate", "")
                    })
        return items

    try:
        s14_path = "IndiCentral\\Homehub_V1\\Phase 1\\Sprint 14"
        s15_path = "IndiCentral\\Homehub_V1\\Phase 1\\Sprint 15"

        s14_ids = run_wiql(s14_path.replace("\\", "\\\\"))
        s15_ids = run_wiql(s15_path.replace("\\", "\\\\"))

        s14_items = get_details(s14_ids)
        s15_items = get_details(s15_ids)

        s14_bugs = [x for x in s14_items if x['type'] == 'Bug']
        s14_stories = [x for x in s14_items if x['type'] == 'User Story']

        s14_bugs_closed = [x for x in s14_bugs if x['state'] == 'Closed']
        s14_bugs_in_testing = [x for x in s14_bugs if x['state'] == 'In Testing']
        s14_bugs_ready_testing = [x for x in s14_bugs if x['state'] == 'Ready for Testing']
        s14_bugs_triage = [x for x in s14_bugs if x['state'] == 'Triage']
        s14_bugs_in_fixing = [x for x in s14_bugs if x['state'] == 'In Fixing']
        s14_bugs_new = [x for x in s14_bugs if x['state'] == 'New']

        s14_stories_completed = [x for x in s14_stories if x['state'] == 'Completed']
        s14_stories_in_testing = [x for x in s14_stories if x['state'] == 'In Testing']
        s14_stories_ready_testing = [x for x in s14_stories if x['state'] == 'Ready for Testing']
        s14_stories_in_dev = [x for x in s14_stories if x['state'] == 'In Development']
        s14_stories_ready_dev = [x for x in s14_stories if x['state'] == 'Ready for Development']
        s14_stories_code_review = [x for x in s14_stories if x['state'] == 'In Code Review']

        s15_bugs = [x for x in s15_items if x['type'] == 'Bug']
        s15_stories = [x for x in s15_items if x['type'] == 'User Story']

        s15_bugs_new = [x for x in s15_bugs if x['state'] == 'New']
        s15_bugs_triage = [x for x in s15_bugs if x['state'] == 'Triage']
        s15_bugs_ready_testing = [x for x in s15_bugs if x['state'] == 'Ready for Testing']

        summary = {
            "metadata": {
                "organization": "indilogic",
                "project": "IndiCentral",
                "team": "Home Hub Team",
                "generatedAt": datetime.now().isoformat(),
                "sprint14Path": s14_path,
                "sprint15Path": s15_path
            },
            "kpi": {
                "sprint14": {
                    "bugs": {
                        "closed": len(s14_bugs_closed),
                        "inTesting": len(s14_bugs_in_testing),
                        "readyForTesting": len(s14_bugs_ready_testing),
                        "inTriage": len(s14_bugs_triage),
                        "inFixing": len(s14_bugs_in_fixing),
                        "new": len(s14_bugs_new),
                        "total": len(s14_bugs)
                    },
                    "userStories": {
                        "completed": len(s14_stories_completed),
                        "inTesting": len(s14_stories_in_testing),
                        "readyForTesting": len(s14_stories_ready_testing),
                        "inDevelopment": len(s14_stories_in_dev),
                        "readyForDevelopment": len(s14_stories_ready_dev),
                        "inCodeReview": len(s14_stories_code_review),
                        "total": len(s14_stories)
                    },
                    "totalWorkItems": len(s14_items)
                },
                "sprint15": {
                    "bugs": {
                        "new": len(s15_bugs_new),
                        "inTriage": len(s15_bugs_triage),
                        "readyForTesting": len(s15_bugs_ready_testing),
                        "total": len(s15_bugs)
                    },
                    "userStories": {
                        "total": len(s15_stories)
                    },
                    "totalWorkItems": len(s15_items)
                }
            },
            "items": {
                "s14_bugs_closed": s14_bugs_closed,
                "s14_bugs_in_testing": s14_bugs_in_testing,
                "s14_bugs_ready_testing": s14_bugs_ready_testing,
                "s14_bugs_triage": s14_bugs_triage,
                "s14_bugs_in_fixing": s14_bugs_in_fixing,
                "s14_stories_completed": s14_stories_completed,
                "s14_stories_in_testing": s14_stories_in_testing,
                "s14_stories_ready_testing": s14_stories_ready_testing,
                "s15_bugs_new": s15_bugs_new,
                "s15_bugs_triage": s15_bugs_triage
            }
        }

        with open(DATA_PATH, "w", encoding="utf-8") as f:
            json.dump(summary, f, indent=2)

        return {"success": True, "data": summary}

    except urllib.error.HTTPError as e:
        return {"success": False, "error": f"HTTP Error {e.code}: {e.reason}. Please verify token has 'Work Items (Read)' permission."}
    except Exception as e:
        return {"success": False, "error": str(e)}

if __name__ == "__main__":
    res = fetch_azure_devops()
    print(json.dumps(res, indent=2))

