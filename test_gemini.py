import urllib.request
import json
import os

url = "https://generativelanguage.googleapis.com/v1beta/models?key=" + os.environ["GEMINI_API_KEY"]

req = urllib.request.Request(url)

try:
    with urllib.request.urlopen(req) as response:
        data = json.loads(response.read().decode('utf-8'))
        print("Available models:")
        for model in data.get('models', []):
            print(model['name'])
except urllib.error.HTTPError as e:
    print("HTTP Error:", e.code)
    try:
        print(e.read().decode('utf-8'))
    except:
        pass
except Exception as e:
    print("Exception:", str(e))
