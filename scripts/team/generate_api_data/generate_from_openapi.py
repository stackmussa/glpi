#!/usr/bin/env python3
"""
Constraint-driven OpenAPI 3.0 test-data generator for GLPI SQE.
Reads openapi/glpi-tickets-sqe.openapi.yaml and emits Equivalence Partition (EP)
and 3-point Boundary Value Analysis (BVA) test vectors.
"""

from __future__ import annotations

import argparse
import json
from pathlib import Path
import yaml


def validate_openapi_spec(spec: dict) -> None:
    for key in ("openapi", "info", "paths", "components"):
        if key not in spec:
            raise ValueError(f"Invalid OpenAPI spec: missing top-level '{key}'")
    if not str(spec["openapi"]).startswith("3."):
        raise ValueError(f"Unsupported OpenAPI version: {spec['openapi']}")
    if "schemas" not in spec["components"]:
        raise ValueError("Invalid OpenAPI spec: missing 'components.schemas'")


def generate_field_vectors(field_name: str, schema: dict, is_required: bool) -> dict:
    ftype = schema.get("type", "string")
    ep: dict[str, list] = {"valid": [], "invalid": []}
    bva: list[dict] = []

    if is_required:
        ep["invalid"].append({"case": "missing_required", "value": None})
    ep["invalid"].append({"case": "null_value", "value": None})

    if ftype == "integer":
        mn = schema.get("minimum")
        mx = schema.get("maximum")
        enum_vals = schema.get("enum")

        if enum_vals:
            ep["valid"].extend({"case": f"enum_{v}", "value": v} for v in enum_vals)
            ep["invalid"].append({"case": "invalid_enum_99", "value": 99})
        elif mn is not None and mx is not None:
            mid = (mn + mx) // 2
            ep["valid"].append({"case": "nominal_mid", "value": mid})

        if mn is not None:
            bva.extend([
                {"point": "below_min", "value": mn - 1, "expected": "invalid"},
                {"point": "at_min", "value": mn, "expected": "valid"},
                {"point": "above_min", "value": mn + 1, "expected": "valid"},
            ])
            ep["invalid"].append({"case": "below_min", "value": mn - 1})
        if mx is not None:
            bva.extend([
                {"point": "below_max", "value": mx - 1, "expected": "valid"},
                {"point": "at_max", "value": mx, "expected": "valid"},
                {"point": "above_max", "value": mx + 1, "expected": "invalid"},
            ])
            ep["invalid"].append({"case": "above_max", "value": mx + 1})

        ep["invalid"].append({"case": "wrong_type_string", "value": "not-an-int"})

    elif ftype == "string":
        min_len = schema.get("minLength")
        max_len = schema.get("maxLength")
        enum_vals = schema.get("enum")

        if enum_vals:
            ep["valid"].extend({"case": f"enum_{v}", "value": v} for v in enum_vals)
            ep["invalid"].append({"case": "invalid_enum", "value": "__INVALID_ENUM__"})
            ep["invalid"].append({"case": "empty_string", "value": ""})
        else:
            nominal = f"[SQE-TEST] {field_name} nominal"
            if min_len is not None and len(nominal) < min_len:
                nominal = "x" * min_len
            if max_len is not None and len(nominal) > max_len:
                nominal = nominal[:max_len]
            ep["valid"].append({"case": "nominal_string", "value": nominal})

            if min_len is not None:
                below_val = "" if min_len <= 1 else "a" * (min_len - 1)
                bva.extend([
                    {"point": "below_minLength", "length": max(0, min_len - 1), "value": below_val, "expected": "invalid"},
                    {"point": "at_minLength", "length": min_len, "value": "a" * min_len, "expected": "valid"},
                    {"point": "above_minLength", "length": min_len + 1, "value": "a" * (min_len + 1), "expected": "valid"},
                ])
                ep["invalid"].append({"case": "below_minLength", "value": below_val})
            else:
                ep["invalid"].append({"case": "empty_string", "value": ""})

            if max_len is not None:
                bva.extend([
                    {"point": "below_maxLength", "length": max_len - 1, "value": "b" * (max_len - 1), "expected": "valid"},
                    {"point": "at_maxLength", "length": max_len, "value": "b" * max_len, "expected": "valid"},
                    {"point": "above_maxLength", "length": max_len + 1, "value": "b" * (max_len + 1), "expected": "invalid"},
                ])
                ep["invalid"].append({"case": "above_maxLength", "value": "b" * (max_len + 1)})

        ep["invalid"].append({"case": "wrong_type_int", "value": 12345})

    return {
        "type": ftype,
        "required": is_required,
        "constraints": {k: schema[k] for k in ("minimum", "maximum", "minLength", "maxLength", "enum") if k in schema},
        "equivalence_partitions": ep,
        "bva_3_point": bva,
    }


def generate_from_spec(spec: dict) -> dict:
    validate_openapi_spec(spec)
    output: dict = {
        "spec_title": spec["info"]["title"],
        "spec_version": spec["info"]["version"],
        "schemas": {},
    }
    for schema_name, schema_def in spec["components"]["schemas"].items():
        req_fields = set(schema_def.get("required", []))
        props = schema_def.get("properties", {})
        output["schemas"][schema_name] = {
            fname: generate_field_vectors(fname, fschema, fname in req_fields)
            for fname, fschema in props.items()
        }
    return output


def main() -> None:
    parser = argparse.ArgumentParser(description="Generate EP & 3-point BVA data from OpenAPI 3.0 YAML")
    parser.add_argument("--spec", default="openapi/glpi-tickets-sqe.openapi.yaml")
    parser.add_argument("--out", default="tests/team/fixtures/generated_api_data.json")
    args = parser.parse_args()

    spec_path = Path(args.spec)
    spec = yaml.safe_load(spec_path.read_text(encoding="utf-8"))
    generated = generate_from_spec(spec)

    out_path = Path(args.out)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(json.dumps(generated, indent=2), encoding="utf-8")
    print(f"Generated EP/BVA vectors for {len(generated['schemas'])} schemas -> {out_path}")


if __name__ == "__main__":
    main()
