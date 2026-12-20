"""Uronexa server: the website, the strip reader and the optional chat helper."""
import hashlib
import json
import os
import urllib.error
import urllib.request

from flask import Flask, jsonify, render_template, request, send_from_directory

import care
import chart
import strip_reader

HERE = os.path.dirname(os.path.abspath(__file__))

# the blockchain the website saves to: the local test network on a computer,
# Sepolia (the public test network) on Vercel. Environment variables can change both.
SEPOLIA = {'id': 11155111, 'rpc': 'https://ethereum-sepolia-rpc.publicnode.com', 'address': '0x3fC50c5aa575e40C9AF5e8397583e13E89A14971'}
LOCAL = {'id': 31337, 'rpc': 'http://127.0.0.1:8545', 'address': '0x5FbDB2315678afecb367f032d93F642f64180aa3'}
_base = SEPOLIA if os.environ.get('VERCEL') else LOCAL
CHAIN = {'id': int(os.environ.get('CHAIN_ID', _base['id'])),
         'rpc': os.environ.get('RPC_URL', _base['rpc']),
         'address': os.environ.get('CONTRACT_ADDRESS', _base['address'])}
# public/static is served by Flask here and by the Vercel CDN when deployed
app = Flask(__name__, static_folder='public/static', static_url_path='/static')
app.config['MAX_CONTENT_LENGTH'] = 15 * 1024 * 1024

# where each pad sits in public/static/img/plate.webp, in percent from the top
PLATE = [('Urobilinogen', 5.5),
         ('Bilirubin', 13.8),
         ('Ketones', 22.1),
         ('Blood', 30.4),
         ('Protein', 38.6),
         ('Nitrite', 46.8),
         ('Leukocytes', 54.9),
         ('Glucose', 63.1),
         ('Specific gravity', 71.2),
         ('pH', 79.2),
         ('White handle', 92.0)]


@app.route('/')
def home():
    return render_template('home.html', organs={k: v['organ'] for k, v in care.INFO.items()})


@app.route('/app')
def dashboard():
    return render_template('app.html', questions=care.QUESTIONS, plate=PLATE, chain=CHAIN)


@app.route('/samples/<path:name>')
def sample(name):
    return send_from_directory(os.path.join(HERE, 'samples'), name)


@app.route('/accuracy')
def accuracy():
    """Numbers measured by tests/benchmark.py."""
    return send_from_directory(os.path.join(HERE, 'tests'), 'benchmark_results.json')


@app.errorhandler(413)
def too_big(_):
    return jsonify({'error': 'This photo is larger than 15 MB. Please use a smaller one.'}), 413


def fingerprint(report):
    """SHA-256 of the result. If one value changes, the fingerprint changes."""
    text = json.dumps(report, sort_keys=True, separators=(',', ':'), ensure_ascii=False)
    return hashlib.sha256(text.encode('utf-8')).hexdigest()


@app.route('/analyze', methods=['POST'])
def analyze():
    """Reads a photo. It is handled in memory only and never saved."""
    file = request.files.get('image')
    if not file or not file.filename:
        return jsonify({'error': 'Please choose a photo first.'}), 400
    try:
        img = strip_reader.decode_image(file.read())
        found = strip_reader.read_strip(img)
    except strip_reader.StripError as e:
        return jsonify({'error': str(e)}), 422
    except Exception:
        app.logger.exception('reading failed')
        return jsonify({'error': 'Something went wrong while reading this photo. Please try another one.'}), 500
    result = chart.score(found['pads'])
    for p in found['pads']:
        levels = chart.LAYOUTS[found['family']]['chart'][p['name']]
        p['scale'] = [['#%02x%02x%02x' % lv[0], lv[1], lv[2], lv[3]] for lv in levels]
        p['info'] = {**care.INFO[p['name']], 'source': care.SOURCES[care.INFO[p['name']]['source']]}
        p['points'] = chart.RULES[p['name']][0] if p['name'] in chart.RULES else 0
    report = {'version': 2, 'score': result['score'],
              'pads': {p['name']: f"{p['result']} ({p['value']})" for p in found['pads']}}
    seen = {k: found[k] for k in ('pads', 'layout', 'family', 'match_error', 'quality', 'angle', 'size')}
    return jsonify({**result, **seen, 'plan': care.plan(found['pads']), 'report': report, 'fingerprint': fingerprint(report)})


@app.route('/plan', methods=['POST'])
def make_plan():
    """The next steps again, with the answers to the short questions. Nothing is saved."""
    data = request.get_json(silent=True) or {}
    pads, known = data.get('pads'), {q[0] for q in care.QUESTIONS}
    try:
        pads = [{'name': p['name'], 'level': int(p['level']), 'normal': bool(p['normal']), 'value': str(p['value']),
                 'match': p.get('match')} for p in pads if p['name'] in care.INFO]
        return jsonify(care.plan(pads, [a for a in data.get('answers', []) if a in known]))
    except (TypeError, KeyError, ValueError):
        return jsonify({'error': 'The result could not be read.'}), 400


@app.route('/fingerprint', methods=['POST'])
def check_fingerprint():
    """Makes the fingerprint of a saved report again, to compare it with the blockchain."""
    report = request.get_json(silent=True)
    if not isinstance(report, dict) or 'pads' not in report or 'score' not in report:
        return jsonify({'error': 'This is not a Uronexa report file.'}), 400
    return jsonify({'fingerprint': fingerprint(report), 'score': report['score']})


COPILOT_PROMPT = """You help a person understand the result of a urine test strip.
Answer only the question, in simple English and in a friendly way. Use short paragraphs.
Use the score and the pad results that you get with the question. Never invent a value.
You are not a doctor and this app is not a medical device. Never give a diagnosis.
If a result is not normal, remind the person to talk to a doctor."""


@app.route('/copilot', methods=['POST'])
def copilot():
    """Chat helper. The Gemini key is read on the server and never sent to the browser."""
    key = os.environ.get('GEMINI_API_KEY')
    if not key:
        return jsonify({'error': 'The chat helper is off. Set GEMINI_API_KEY and start the server again.'}), 503

    data = request.get_json(silent=True) or {}
    message = str(data.get('message', '')).strip()[:2000]
    if not message:
        return jsonify({'error': 'Please write a question.'}), 400

    contents = []
    history = data.get('history')
    for item in (history if isinstance(history, list) else [])[-10:]:
        if isinstance(item, dict) and item.get('role') in ('user', 'model'):
            contents.append({'role': item['role'], 'parts': [{'text': str(item.get('text', ''))[:4000]}]})
    facts = f"Score: {data.get('score')} of 100. Pads: {json.dumps(data.get('biomarkers', {}))[:4000]}"
    contents.append({'role': 'user', 'parts': [{'text': f"{facts}\nQuestion: {message}"}]})

    body = json.dumps({'systemInstruction': {'parts': [{'text': COPILOT_PROMPT}]}, 'contents': contents}).encode('utf-8')
    # when one Google model is busy (503 or 429), the next one is tried
    models = [os.environ.get('GEMINI_MODEL', 'gemini-flash-lite-latest'), 'gemini-3.5-flash-lite', 'gemini-flash-latest']
    problem = 'no answer'
    for model in dict.fromkeys(models):
        req = urllib.request.Request(
            f'https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent',
            data=body, headers={'Content-Type': 'application/json', 'x-goog-api-key': key})
        try:
            with urllib.request.urlopen(req, timeout=20) as response:
                answer = json.loads(response.read().decode('utf-8'))
            return jsonify({'reply': answer['candidates'][0]['content']['parts'][0]['text']})
        except urllib.error.HTTPError as e:
            if e.code in (400, 401, 403):
                return jsonify({'error': f'The chat helper could not answer (Google said {e.code}). Check your key.'}), 502
            problem = f'Google said {e.code}'
        except Exception as e:
            problem = type(e).__name__
        app.logger.warning('chat model %s failed: %s', model, problem)
    return jsonify({'error': f'Google is busy right now ({problem}). Please try again in a minute.'}), 502


if __name__ == '__main__':
    app.run(host=os.environ.get('HOST', '127.0.0.1'), port=int(os.environ.get('PORT', 5000)),
            debug=os.environ.get('FLASK_DEBUG') == '1')
