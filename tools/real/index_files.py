"""Write src/cast/real/index.json: every file of the realistic-people library, for background prefetch."""
import os, json
R = os.path.join(os.path.dirname(__file__), '..', '..', 'src', 'cast', 'real')
files = sorted(os.path.relpath(os.path.join(d, f), R).replace(os.sep, '/') for d, _, fs in os.walk(R) for f in fs if f != 'index.json')
size = sum(os.path.getsize(os.path.join(R, f)) for f in files)
json.dump({'files': files, 'bytes': size}, open(os.path.join(R, 'index.json'), 'w'))
print(len(files), 'files', round(size / 1e6, 1), 'MB')
