"""Print shell assignments from a loudnorm measurement log (first pass).

Usage: ffmpeg ... loudnorm=print_format=json ... 2>loud1.log
       eval $(python3 tools/loudnorm_args.py loud1.log)
"""
import json
import re
import sys

m = re.search(r"\{[^}]*\}", open(sys.argv[1]).read())
d = json.loads(m.group(0))
print(f"MI={d['input_i']} MTP={d['input_tp']} MLRA={d['input_lra']} "
      f"MTH={d['input_thresh']} MOF={d['target_offset']}")
