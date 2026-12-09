"""Junta um ficheiro JSON parcial às mensagens: python3 scripts/i18n/merge.py <parcial.json>
O parcial tem a forma {"pt-PT": {...}, "pt-BR": {...}}."""
import json, sys, collections

def deep_merge(a, b):
    for k, v in b.items():
        if isinstance(v, dict) and isinstance(a.get(k), dict):
            deep_merge(a[k], v)
        else:
            a[k] = v

part = json.load(open(sys.argv[1]), object_pairs_hook=collections.OrderedDict)
for loc, tree in part.items():
    p = f"messages/{loc}.json"
    d = json.load(open(p), object_pairs_hook=collections.OrderedDict)
    deep_merge(d, tree)
    with open(p, "w") as f:
        json.dump(d, f, ensure_ascii=False, indent=2)
        f.write("\n")
