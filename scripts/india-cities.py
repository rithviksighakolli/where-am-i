"""Build the list of guessable cities, with GeoNames coordinates -> src/data/india/cities.json

Usage: python3 scripts/india-cities.py path/to/cities15000.txt
Source: https://download.geonames.org/export/dump/cities15000.zip (CC BY 4.0)

To add a city, add "Name=Alias=Alias" under its state and run this again.
"""
import json, pathlib, re, sys

OUT = pathlib.Path(__file__).parent.parent / "src/data/india/cities.json"
STATES = {
    ("01", "Andaman and Nicobar Islands"): "Sri Vijaya Puram=Port Blair",
    ("02", "Andhra Pradesh"): "Visakhapatnam=Vizag=Waltair, Vijayawada=Bezawada, Guntur, Nellore, Kurnool, Tirupati, Rajahmundry=Rajamahendravaram, Kakinada, Anantapur",
    ("30", "Arunachal Pradesh"): "Itanagar",
    ("03", "Assam"): "Guwahati=Gauhati, Silchar, Dibrugarh, Jorhat, Tezpur",
    ("34", "Bihar"): "Patna, Gaya, Bhagalpur, Muzaffarpur, Darbhanga",
    ("05", "Chandigarh"): "Chandigarh",
    ("37", "Chhattisgarh"): "Raipur, Bilaspur, Bhilai, Jagdalpur",
    ("07", "Delhi"): "New Delhi=Delhi",
    ("33", "Goa"): "Panaji=Panjim, Margao=Madgaon",
    ("09", "Gujarat"): "Ahmedabad=Amdavad, Surat, Vadodara=Baroda, Rajkot, Bhavnagar, Jamnagar, Gandhinagar, Bhuj, Porbandar, Junagadh",
    ("10", "Haryana"): "Gurugram=Gurgaon, Faridabad, Panipat, Ambala, Hisar, Karnal",
    ("11", "Himachal Pradesh"): "Shimla=Simla, Dharamshala=Dharamsala, Mandi, Solan",
    ("12", "Jammu and Kashmir"): "Srinagar, Jammu, Anantnag",
    ("38", "Jharkhand"): "Ranchi, Jamshedpur=Tatanagar, Dhanbad, Bokaro=Bokaro Steel City",
    ("19", "Karnataka"): "Bengaluru=Bangalore, Mysuru=Mysore, Mangaluru=Mangalore, Hubballi=Hubli, Belagavi=Belgaum, Ballari=Bellary, Kalaburagi=Gulbarga, Shivamogga=Shimoga, Udupi, Vijayapura=Bijapur",
    ("13", "Kerala"): "Kochi=Cochin=Ernakulam, Thiruvananthapuram=Trivandrum, Kozhikode=Calicut, Thrissur=Trichur, Kollam=Quilon, Kannur=Cannanore, Alappuzha=Alleppey, Palakkad=Palghat",
    ("41", "Ladakh"): "Leh",
    ("35", "Madhya Pradesh"): "Bhopal, Indore, Gwalior, Jabalpur, Ujjain, Sagar, Rewa",
    ("16", "Maharashtra"): "Mumbai=Bombay, Pune=Poona, Nagpur, Nashik=Nasik, Chhatrapati Sambhajinagar=Aurangabad, Solapur=Sholapur, Kolhapur, Amravati, Nanded, Ratnagiri",
    ("17", "Manipur"): "Imphal",
    ("18", "Meghalaya"): "Shillong",
    ("31", "Mizoram"): "Aizawl",
    ("20", "Nagaland"): "Kohima, Dimapur",
    ("21", "Odisha"): "Bhubaneswar, Cuttack, Puri, Rourkela, Sambalpur, Berhampur=Brahmapur",
    ("22", "Puducherry"): "Puducherry=Pondicherry",
    ("23", "Punjab"): "Amritsar, Ludhiana, Jalandhar, Patiala, Bathinda",
    ("24", "Rajasthan"): "Jaipur, Udaipur, Jodhpur, Jaisalmer, Bikaner, Ajmer, Kota, Alwar, Bharatpur",
    ("29", "Sikkim"): "Gangtok",
    ("25", "Tamil Nadu"): "Chennai=Madras, Madurai, Coimbatore=Kovai, Tiruchirappalli=Trichy, Salem, Tirunelveli, Vellore, Thanjavur=Tanjore, Thoothukudi=Tuticorin, Kanchipuram, Kanyakumari, Erode",
    ("40", "Telangana"): "Hyderabad, Warangal, Nizamabad, Karimnagar, Khammam",
    ("26", "Tripura"): "Agartala",
    ("36", "Uttar Pradesh"): "Lucknow, Varanasi=Banaras=Benares=Kashi, Kanpur=Cawnpore, Agra, Prayagraj=Allahabad, Noida, Ghaziabad, Meerut, Bareilly, Aligarh, Gorakhpur, Jhansi, Mathura, Ayodhya",
    ("39", "Uttarakhand"): "Dehradun, Haridwar=Hardwar, Rishikesh, Nainital, Haldwani",
    ("28", "West Bengal"): "Kolkata=Calcutta, Howrah, Siliguri, Darjeeling, Durgapur, Asansol, Kharagpur",
}

rows = [l.rstrip("\n").split("\t") for l in open(sys.argv[1], encoding="utf-8")]
rows = [r for r in rows if r[8] == "IN"]
cities, missing = [], []
for (code, state), names in STATES.items():
    for entry in names.split(", "):
        name, *aliases = entry.split("=")
        wanted = {n.lower() for n in (name, *aliases)}
        strong = [r for r in rows if r[10] == code and {r[1].lower(), r[2].lower()} & wanted]
        weak = [r for r in rows if r[10] == code and wanted & {a.lower() for a in r[3].split(",")}]
        if not (strong or weak):
            missing.append(f"{name} ({state})")
            continue
        best = max(strong or weak, key=lambda r: int(r[14]))
        slug = re.sub(r"[^a-z]+", "-", name.lower())
        cities.append({"id": slug, "name": name, "region": state, "aliases": aliases,
                       "lat": round(float(best[4]), 3), "lon": round(float(best[5]), 3)})
cities.sort(key=lambda c: c["name"])
OUT.write_text("[\n" + ",\n".join("  " + json.dumps(c, ensure_ascii=False) for c in cities) + "\n]\n")
print(len(cities), "cities saved; missing:", missing)
