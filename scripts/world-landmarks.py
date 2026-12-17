"""Build the list of guessable landmarks, with Wikidata coordinates -> src/data/world/landmarks.json

Usage: python3 scripts/world-landmarks.py
Source: https://www.wikidata.org (CC0)

One per line: name = alias = alias | country | English Wikipedia title, where that differs from the name.
"""
import json, pathlib, re, subprocess, time, unicodedata, urllib.parse

OUT = pathlib.Path(__file__).parent.parent / "src/data/world/landmarks.json"
LIST = """
Eiffel Tower = Tour Eiffel | France
Arc de Triomphe | France
Louvre = Louvre Museum | France
Notre-Dame de Paris = Notre Dame | France
Palace of Versailles | France
Mont-Saint-Michel = Mont St Michel | France
Colosseum = Coliseum | Italy
Leaning Tower of Pisa = Tower of Pisa | Italy
Trevi Fountain | Italy
Pompeii | Italy
Mount Vesuvius | Italy
Milan Cathedral = Duomo di Milano | Italy
St Mark's Square = Piazza San Marco | Italy | Piazza San Marco
St Peter's Basilica | Vatican City | St. Peter's Basilica
Sagrada Família = La Sagrada Familia | Spain
Alhambra | Spain
Guggenheim Museum Bilbao | Spain
Belém Tower | Portugal
Big Ben = Elizabeth Tower | United Kingdom
Tower Bridge | United Kingdom
Tower of London | United Kingdom
Buckingham Palace | United Kingdom
London Eye | United Kingdom
Stonehenge | United Kingdom
Edinburgh Castle | United Kingdom
Loch Ness | United Kingdom
Giant's Causeway | United Kingdom
Cliffs of Moher | Ireland
Brandenburg Gate | Germany
Cologne Cathedral | Germany
Neuschwanstein Castle | Germany
Atomium | Belgium
Anne Frank House | Netherlands
Matterhorn | Switzerland and Italy
Charles Bridge | Czechia
Schönbrunn Palace | Austria
Hungarian Parliament Building = Budapest Parliament | Hungary
Auschwitz concentration camp = Auschwitz-Birkenau | Poland
Bran Castle = Dracula's Castle | Romania
Acropolis of Athens = Parthenon | Greece
Little Mermaid statue | Denmark | The Little Mermaid (statue)
Geirangerfjord | Norway | Geirangerfjord
Blue Lagoon | Iceland | Blue Lagoon (geothermal spa)
Saint Basil's Cathedral = St Basil's Cathedral | Russia
Hermitage Museum = Winter Palace | Russia
Lake Baikal | Russia
Hagia Sophia = Ayasofya | Türkiye
Blue Mosque | Türkiye | Blue Mosque, Istanbul
Ephesus | Türkiye
Pamukkale | Türkiye
Petra | Jordan
Western Wall = Wailing Wall | Jerusalem
Dome of the Rock | Jerusalem
Great Mosque of Mecca = Kaaba = Masjid al-Haram | Saudi Arabia | Masjid al-Haram
Burj Khalifa | United Arab Emirates
Burj Al Arab | United Arab Emirates
Sheikh Zayed Grand Mosque | United Arab Emirates | Sheikh Zayed Grand Mosque
Persepolis | Iran
Registan | Uzbekistan
Taj Mahal | India
Gateway of India | India
Red Fort | India
Golden Temple | India
Mount Everest = Everest | Nepal and China
Sigiriya = Lion Rock | Sri Lanka
Great Wall of China | China
Forbidden City | China
Terracotta Army = Terracotta Warriors | China
Potala Palace | China
Oriental Pearl Tower | China | Oriental Pearl Tower
Mount Fuji = Fujisan | Japan
Tokyo Tower | Japan
Tokyo Skytree | Japan
Fushimi Inari Shrine | Japan | Fushimi Inari-taisha
Hiroshima Peace Memorial | Japan
Gyeongbokgung Palace | South Korea | Gyeongbokgung
Taipei 101 | Taiwan
Angkor Wat | Cambodia
Ha Long Bay = Halong Bay | Vietnam | Hạ Long Bay
Grand Palace, Bangkok | Thailand | Grand Palace
Shwedagon Pagoda | Myanmar
Petronas Towers = Petronas Twin Towers | Malaysia
Marina Bay Sands | Singapore
Merlion | Singapore | Merlion Park
Borobudur | Indonesia
Mount Bromo | Indonesia
Sydney Opera House | Australia
Sydney Harbour Bridge | Australia
Uluru = Ayers Rock | Australia
Great Barrier Reef | Australia
Milford Sound | New Zealand | Milford Sound
Hobbiton Movie Set | New Zealand
Moai of Easter Island = Easter Island = Rapa Nui | Chile | Easter Island
Torres del Paine | Chile | Torres del Paine National Park
Pyramids of Giza = Great Pyramid of Giza = Great Sphinx | Egypt | Giza pyramid complex
Abu Simbel | Egypt | Abu Simbel
Valley of the Kings | Egypt
Hassan II Mosque | Morocco
Mount Kilimanjaro = Kilimanjaro | Tanzania
Victoria Falls = Mosi-oa-Tunya | Zambia and Zimbabwe
Table Mountain | South Africa
Robben Island | South Africa
Lalibela = Rock-hewn churches of Lalibela | Ethiopia
Great Mosque of Djenné | Mali
Statue of Liberty | United States
Empire State Building | United States
Times Square | United States
Brooklyn Bridge | United States
White House | United States
Golden Gate Bridge | United States
Hollywood Sign | United States
Alcatraz Island | United States
Grand Canyon | United States
Mount Rushmore | United States
Yellowstone National Park | United States
Space Needle | United States
Gateway Arch | United States
Niagara Falls | Canada and United States
CN Tower | Canada
Chichén Itzá | Mexico | Chichen Itza
Teotihuacán | Mexico | Teotihuacan
Tikal | Guatemala
Panama Canal | Panama
Machu Picchu | Peru
Nazca Lines | Peru | Nazca lines
Christ the Redeemer = Cristo Redentor | Brazil | Christ the Redeemer (statue)
Sugarloaf Mountain | Brazil
Iguazu Falls = Iguaçu Falls | Argentina and Brazil
Angel Falls | Venezuela
Perito Moreno Glacier | Argentina
Galápagos Islands | Ecuador
Salar de Uyuni = Uyuni Salt Flat | Bolivia
"""

rows = []
for line in LIST.strip().splitlines():
    names, country, *title = [part.strip() for part in line.split("|")]
    name, *aliases = [n.strip() for n in names.split("=")]
    rows.append((name, aliases, country, title[0] if title else name))


def fetch(titles):
    params = {"action": "wbgetentities", "sites": "enwiki", "titles": "|".join(titles), "redirects": "yes",
              "props": "claims|sitelinks", "sitefilter": "enwiki", "format": "json", "formatversion": 2}
    url = "https://www.wikidata.org/w/api.php?" + urllib.parse.urlencode(params)
    raw = subprocess.run(["curl", "-sf", "--retry", "3", "-A", "landmark-list-builder/1.0", url], capture_output=True, check=True).stdout
    found = {}
    for e in json.loads(raw)["entities"].values():
        claims = [c for c in e.get("claims", {}).get("P625", []) if c["mainsnak"]["snaktype"] == "value"]
        claims.sort(key=lambda c: c["rank"] != "preferred")
        if claims:
            v = claims[0]["mainsnak"]["datavalue"]["value"]
            found[e["sitelinks"]["enwiki"]["title"]] = (round(v["latitude"], 3), round(v["longitude"], 3))
    return found


places = {}
for i in range(0, len(rows), 40):
    places |= fetch([r[3] for r in rows[i : i + 40]])
    time.sleep(1)

landmarks, missing = [], []
for name, aliases, country, title in rows:
    if title not in places:
        missing.append(name)
        continue
    plain = unicodedata.normalize("NFD", name.lower().replace("'", "")).encode("ascii", "ignore").decode()
    lat, lon = places[title]
    landmarks.append({"id": re.sub(r"[^a-z0-9]+", "-", plain), "name": name, "region": country,
                      "aliases": aliases, "lat": lat, "lon": lon})
landmarks.sort(key=lambda p: p["name"])
OUT.write_text("[\n" + ",\n".join("  " + json.dumps(p, ensure_ascii=False) for p in landmarks) + "\n]\n")
print(len(landmarks), "landmarks saved; missing:", missing)
