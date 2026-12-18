#!/bin/sh
# Double-click to preview the site. Close the window to stop.
cd "$(dirname "$0")" || exit 1
(sleep 1; open http://localhost:4173) &
python3 preview.py
