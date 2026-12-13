import unittest

from site_csv import location


class LocationTests(unittest.TestCase):
    def test_country_then_city_state_only_without_city(self) -> None:
        self.assertEqual(location({"city": "Bangalore", "state": "KA", "country": "🇮🇳 IN"}), "🇮🇳 IN, Bangalore")
        self.assertEqual(location({"city": "", "state": "Karnataka", "country": "🇮🇳 IN"}), "🇮🇳 IN, Karnataka")
        self.assertEqual(location({"city": "", "state": "", "country": ""}), "")
