import json
import re

def name_to_filename(name):
    return re.sub(r'\s+', '_', name.lower().strip()) + '.jpg'

with open('nuclear_bracket _feuille.csv', 'r', encoding='utf-8') as f:
    lines = [l.strip() for l in f.readlines()]

b1 = []
b2 = []
b3 = []
current_bracket = 1

for line in lines:
    if not line:
        continue
    if '2EME BRACKET' in line:
        current_bracket = 2
        continue
    if '3EME BRACKET' in line:
        current_bracket = 3
        continue
    if line == ',':
        continue
        
    parts = line.split(',')
    if len(parts) >= 2:
        name = parts[0].strip()
        link = ','.join(parts[1:]).strip()
        if name:
            obj = {
                'name': name,
                'link': link,
                'sourceBracket': current_bracket,
                'image': name_to_filename(name)
            }
            if current_bracket == 1:
                b1.append(obj)
            elif current_bracket == 2:
                b2.append(obj)
            elif current_bracket == 3:
                b3.append(obj)

def build_array_str(arr, source):
    out = []
    for i, p in enumerate(arr[:128]):
        id_str = f"b{source}-{i}-{re.sub(r'[^a-zA-Z0-9]', '', p['name'])}"
        out.append(f'    {{ id: "{id_str}", name: {json.dumps(p["name"])}, link: {json.dumps(p["link"])}, sourceBracket: {source}, image: {json.dumps(p["image"])} }}')
    return ",\n".join(out)

t1_str = f"export const tournament1Data = [\n{build_array_str(b1, 1)}\n];"
t2_str = f"export const tournament2Data = [\n{build_array_str(b2, 2)}\n];"
t3_str = f"export const tournament3Data = [\n{build_array_str(b3, 3)}\n];"

functions_str = """
export const nameToFilename = (name) => {
    return name.toLowerCase().trim().replace(/\\s+/g, '_') + '.jpg';
};

export const getImagePath = (participant) => {
    if (!participant) return '';
    const source = participant.sourceBracket || 1;
    const filename = participant.image || nameToFilename(participant.name);
    return `/images/bracket${source}/${filename}`;
};

export const createRandomTournament = (size = 128) => {
    const all = [
        ...tournament1Data,
        ...tournament2Data,
        ...tournament3Data
    ];

    for (let i = all.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [all[i], all[j]] = [all[j], all[i]];
    }

    return all.slice(0, size);
};

export const getTournamentParticipants = (tournamentId) => {
    if (tournamentId === 1) return [...tournament1Data];
    if (tournamentId === 2) return [...tournament2Data];
    if (tournamentId === 3) return [...tournament3Data];
    if (tournamentId === "random") return createRandomTournament(128);
    return [];
};
"""

final_file = "// Auto-generated tournaments data\\n\\n" + t1_str + "\\n\\n" + t2_str + "\\n\\n" + t3_str + "\\n\\n" + functions_str

with open('src/data/tournaments.js', 'w', encoding='utf-8') as f:
    f.write(final_file)

print(f"B1: {len(b1)}, B2: {len(b2)}, B3: {len(b3)}")
