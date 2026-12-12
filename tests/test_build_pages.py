import unittest

from build_pages import similar


def row(domain, topics, country="", score="1"):
    return {"domain": domain, "author": "", "topics": topics, "country": country, "score": score}


class SimilarTests(unittest.TestCase):
    def test_ranks_by_topic_overlap_then_country_and_skips_self(self) -> None:
        me = row("me.dev", "ai, data", country="IN")
        rows = [
            me,
            row("one.dev", "ai"),
            row("two.dev", "ai, data"),
            row("local.dev", "ai", country="IN"),
            row("none.dev", "cooking"),
        ]
        self.assertEqual([r["domain"] for r in similar(me, rows)], ["two.dev", "local.dev", "one.dev"])
