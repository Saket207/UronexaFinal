"""Quick checks of the server. Run them with: python -m unittest discover tests"""
import io
import os
import sys
import unittest

import cv2
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(HERE))
from app import app                             # noqa: E402

SAMPLES = os.path.join(os.path.dirname(HERE), 'samples')
SCORES = {1: 0, 2: 20, 3: 20, 4: 0, 5: 20, 6: 95, 7: 0}


class Server(unittest.TestCase):
    def setUp(self):
        self.web = app.test_client()

    def read(self, raw, name='photo.jpeg'):
        return self.web.post('/analyze', data={'image': (io.BytesIO(raw), name)})

    def sample(self, i):
        with open(os.path.join(SAMPLES, f'strip-{i}.jpeg'), 'rb') as f:
            return self.read(f.read()).get_json()

    def test_pages_open(self):
        for page in ('/', '/app', '/accuracy', '/samples/strip-1.jpeg'):
            with self.web.get(page) as r:
                self.assertEqual(r.status_code, 200, page)

    def test_every_sample_gives_its_score(self):
        for i, score in SCORES.items():
            result = self.sample(i)
            self.assertEqual(result['score'], score, f'strip-{i}')
            self.assertEqual(len(result['pads']), 10)

    def test_a_picture_without_a_strip_is_refused(self):
        empty = cv2.imencode('.jpg', np.full((800, 600, 3), 200, np.uint8))[1].tobytes()
        self.assertEqual(self.read(empty).status_code, 422)
        self.assertEqual(self.read(b'hello', 'a.txt').status_code, 422)
        self.assertEqual(self.web.post('/analyze').status_code, 400)

    def test_one_changed_value_changes_the_fingerprint(self):
        result = self.sample(2)
        same = self.web.post('/fingerprint', json=result['report']).get_json()['fingerprint']
        other = self.web.post('/fingerprint', json={**result['report'], 'score': 5}).get_json()['fingerprint']
        self.assertEqual(same, result['fingerprint'])
        self.assertNotEqual(other, result['fingerprint'])

    def test_a_fever_changes_the_plan(self):
        pads = self.sample(2)['pads']
        calm = self.web.post('/plan', json={'pads': pads, 'answers': []}).get_json()
        fever = self.web.post('/plan', json={'pads': pads, 'answers': ['fever']}).get_json()
        self.assertGreater(fever['rank'], calm['rank'])
        self.assertEqual(self.web.post('/plan', json={'pads': None}).status_code, 400)

    def test_chat_is_off_without_a_key(self):
        os.environ.pop('GEMINI_API_KEY', None)
        self.assertEqual(self.web.post('/copilot', json={'message': 'hi'}).status_code, 503)


if __name__ == '__main__':
    unittest.main()
