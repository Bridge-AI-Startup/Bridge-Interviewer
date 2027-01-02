"""Reports a failed compile as the run's load error. Usage: compile_error.py <language> <function>"""
import json, os, re, sys

language, name = sys.argv[1], sys.argv[2]
text = open("compile.txt", encoding="utf-8", errors="replace").read()
missing = False
if language == "cpp":
    # Only the generated main.cpp names the function: an error there means it isn't defined as the tests call it.
    own = [l for l in text.splitlines() if re.match(r"^(\./)?solution\.cpp:\d+", l)]
    missing = not own and re.search(r"main\.cpp:\d+", text) is not None
if missing:
    message = f"Define a function named {name}, outside any class."
else:
    text = re.sub(r"(?m)^In file included from .*\n", "", text)
    text = re.sub(r"(?:\./)?(?:Solution\.java|solution\.cpp):(\d+)(?::\d+)?:", r"line \1:", text)
    lines = [l for l in text.splitlines() if l.strip()]
    message = "\n".join(lines[:14])[:1400] or "Your code didn't compile."
sys.stdout.write("\n" + os.environ.get("RESULT_MARKER", "__RESULT__") + json.dumps({"loadError": message}) + "\n")
