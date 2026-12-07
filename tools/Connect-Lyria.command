#!/usr/bin/python3
"""One-time, private soundtrack generation on the composer's Mac."""
import base64
import binascii
import getpass
import json
import os
import subprocess
import tempfile
import urllib.error
import urllib.request
from pathlib import Path

ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta/interactions'
PROMPT = (
    'Write a 30-second original instrumental for Saturday on Main. A child leaves a sunny '
    'apartment and walks through a small town to meet Pip the dog. Japanese acoustic pop '
    'with a Brazilian bossa nova pulse at 90 BPM. 0–7 seconds: solo nylon-string guitar, '
    'a two-bar syncopated hook with one held note and a breath. 7–20 seconds: the door opens. '
    'A gently plucked upright bass and brushed snare enter. Warm acoustic piano answers only '
    'in the gaps. 20–30 seconds: return to the hook, change its last note, and finish with a '
    'clean turnaround. Natural finger noise, intimate stereo, relaxed timing. Instrumental '
    'throughout. Leave environmental sounds for the game.'
)

def render(key):
    payload = {'model': 'lyria-3-clip-preview', 'input': PROMPT}
    request = urllib.request.Request(ENDPOINT, data=json.dumps(payload).encode(), headers={
        'Content-Type': 'application/json', 'Api-Revision': '2026-05-20', 'x-goog-api-key': key})
    with urllib.request.urlopen(request, timeout=240) as response:
        result = json.load(response)
    for step in result.get('steps', []):
        if step.get('type') != 'model_output':
            continue
        for block in step.get('content', []):
            if block.get('type') == 'audio' and block.get('data'):
                data = base64.b64decode(block['data'], validate=True)
                if data.startswith(b'RIFF'):
                    return data, '.wav'
                if data.startswith(b'ID3') or (len(data)>1 and data[0]==255 and data[1]&224==224):
                    return data, '.mp3'
                raise ValueError('Google returned an unrecognized audio format.')
    raise ValueError('Google returned no audio. Check the request in your Google project before retrying.')

def main():
    print('Main Street Money · Lyria soundtrack studio\nThis generates one paid 30-second Saturday on Main audition.')
    key = os.environ.get('GEMINI_API_KEY') or getpass.getpass('Google Gemini API key (hidden): ').strip()
    if not key:
        print('Cancelled.')
        return
    print('Generating your recording with Google…', flush=True)
    try:
        data, ext = render(key)
    except urllib.error.HTTPError as error:
        advice = {400:'Check that the key is valid and the model is enabled.', 401:'Check your API key.',
                  403:'Check project billing, model access, and API key restrictions.', 429:'Check available quota.'}
        print('Google returned HTTP', error.code, advice.get(error.code, 'Check the request in your Google project.'))
        return
    except (OSError, ValueError, binascii.Error) as error:
        print('Could not finish the audition.', str(error))
        return
    dest = Path.home()/'Music'/'Main Street Money'
    dest.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(dir=dest, prefix='Saturday-on-Main-Lyria-', suffix=ext, delete=False) as f:
        f.write(data)
    print('Saved', f.name)
    subprocess.run(['/usr/bin/open', '-R', f.name], check=False)

if __name__ == '__main__':
    main()
