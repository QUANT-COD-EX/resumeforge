import json
import os
import unittest
from io import BytesIO
from unittest.mock import patch

from services import llm_router


def reply(result, gemini=False):
    text = json.dumps(result)
    payload = ({"candidates": [{"content": {"parts": [{"text": text}]}}]} if gemini
               else {"choices": [{"message": {"content": text}}]})
    return BytesIO(json.dumps(payload).encode())


@patch.dict(os.environ, {"GROQ_API_KEY": "groq-test", "GEMINI_API_KEY": "gemini-test"}, clear=True)
class RouterTests(unittest.TestCase):
    def test_tasks(self):
        for task, result in [
            ("feedback", dict(score=7, strengths=[], weaknesses=[], improvements=["Add detail"])),
            ("rewrite", dict(improvedBullet="Designed navigation")),
            ("tailor", dict(matchScore=0, tailoredSummary="Designer", missingKeywords=[], quickWins=[], atsWarnings=[])),
            ("ats", dict(overallScore=75, sectionScores={"skills": 75}, atsChecks={"contactInfo": {"score": 75}})),
        ]:
            with self.subTest(task=task), patch.object(llm_router, "urlopen", side_effect=[
                reply({"error": "invalid"}), reply(result, gemini=True)
            ]) as send:
                data = llm_router.generate_structured_json("prompt", task)
                self.assertTrue(data["provider"].startswith("Gemini"))
                self.assertEqual(send.call_count, 2)
                self.assertEqual(send.call_args.kwargs["timeout"], 8)
                self.assertNotIn("gemini-test", send.call_args.args[0].full_url)

    def test_gemini_first(self):
        os.environ["AI_PRIMARY_PROVIDER"] = "gemini"
        with patch.object(llm_router, "urlopen", side_effect=[
            TimeoutError(), reply({"improvedBullet": "Built navigation"})
        ]) as send:
            result = llm_router.generate_structured_json("prompt", "rewrite")
            self.assertIn("gpt-oss", result["provider"])
            self.assertIn("googleapis", send.call_args_list[0].args[0].full_url)

    def test_model_backup(self):
        with patch.object(llm_router, "urlopen", side_effect=[
            BytesIO(b"invalid"), OSError(), reply({"improvedBullet": "Built navigation"})
        ]):
            result = llm_router.generate_structured_json("prompt", "rewrite")
            self.assertIn("llama", result["provider"])

    def test_redaction(self):
        with patch.object(llm_router, "urlopen", side_effect=OSError("secret")):
            with self.assertRaisesRegex(RuntimeError, "^AI service unavailable. Please try again later.$"):
                llm_router.generate_structured_json("prompt", "rewrite")
