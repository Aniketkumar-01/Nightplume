"""Generate the offline English equipment name index from cached Neverless game files."""
import json
import sys
from pathlib import Path

directory = Path(sys.argv[1])
def read(name):
    return json.loads((directory / (name + ".json")).read_text(encoding="utf-8"))

en = read("en")
def labels(table, field, namespace):
    result = {key: en[namespace][value[field]["Key"]] for key, value in read(table).items()}
    if not result or not all(isinstance(x, str) and 0 < len(x) <= 80 for x in result.values()):
        raise ValueError("Invalid game labels")
    return dict(sorted(result.items(), key=lambda pair: pair[1].casefold()))

index = {
    "version":read("version")["resVersion"],
    "arcs":labels("dt_forkitemdata","ItemName",read("st_fork")["TableNamespace"]),
    "sets":labels("dt_equipmentsuitdata","SuitTitle","ST_Equipment")
}
destination = Path(__file__).resolve().parents[1] / "data/gear.json"
destination.write_text(json.dumps(index, ensure_ascii=False, indent=2)+"\n", encoding="utf-8")
