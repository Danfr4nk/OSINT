import unittest
from benchmark import words, edit_distance, metrics

class BenchmarkTests(unittest.TestCase):
    def test_normalization(self):
        self.assertEqual(words("Don't, STOP!"), ["don't", "stop"])
    def test_edits(self):
        self.assertEqual(edit_distance(["a", "b"], ["a", "c", "d"]), 2)
    def test_abstention(self):
        m = metrics([{"reference":"one two", "prediction":"one two"},
                     {"reference":"three four", "prediction":None}])
        self.assertEqual(m["coverage"], .5)
        self.assertEqual(m["accepted_wer"], 0)
        self.assertEqual(m["overall_wer_abstention_as_deletion"], .5)
    def test_all_abstain(self):
        m = metrics([{"reference":"one", "prediction":None}])
        self.assertIsNone(m["accepted_wer"])
        self.assertEqual(m["overall_wer_abstention_as_deletion"], 1)

if __name__ == "__main__":
    unittest.main()
