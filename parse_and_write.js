const fs = require('fs');
const path = require('path');

const csvContent = fs.readFileSync('nuclear_bracket _feuille.csv', 'utf-8');
const lines = csvContent.split('\n').map(l => l.trim());

let b1 = [], b2 = [], b3 = [];
let currentBracket = 1;

for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!line) continue;
    if (line.includes('2EME BRACKET')) {
        currentBracket = 2;
        continue;
    }
    if (line.includes('3EME BRACKET')) {
        currentBracket = 3;
        continue;
    }
    if (line === ',') continue;

    const parts = line.split(',');
    if (parts.length >= 2) {
        const name = parts[0].trim();
        const link = parts.slice(1).join(',').trim();
        if (name) {
            const obj = { name, link };
            if (currentBracket === 1) b1.push(obj);
            if (currentBracket === 2) b2.push(obj);
            if (currentBracket === 3) b3.push(obj);
        }
    }
}

// Name to filename function exactly as requested
const nameToFilename = (name) => {
    return name
        .toLowerCase()
        .trim()
        .replace(/\s+/g, '_')
        + '.jpg';
};

const buildArrayStr = (arr, source) => {
    return arr.slice(0, 128).map((p, i) => {
        const id = `b${source}-${i}-${p.name.replace(/[^a-zA-Z0-9]/g, '')}`;
        return `    { id: "${id}", name: ${JSON.stringify(p.name)}, link: ${JSON.stringify(p.link)}, sourceBracket: ${source}, image: ${JSON.stringify(nameToFilename(p.name))} }`;
    }).join(',\n');
};

const t1Str = `export const tournament1Data = [\n${buildArrayStr(b1, 1)}\n];`;
const t2Str = `export const tournament2Data = [\n${buildArrayStr(b2, 2)}\n];`;
const t3Str = `export const tournament3Data = [\n${buildArrayStr(b3, 3)}\n];`;

const functionsStr = `
// Convert name to filename format
export const nameToFilename = (name) => {
    return name.toLowerCase().trim().replace(/\\s+/g, '_') + '.jpg';
};

// Get image path for a participant object
export const getImagePath = (participant) => {
    if (!participant) return '';
    const source = participant.sourceBracket || 1;
    const filename = participant.image || nameToFilename(participant.name);
    return \`/images/bracket\${source}/\${filename}\`;
};

// Create a random tournament mixing brackets 1, 2, 3
export const createRandomTournament = (size = 128) => {
    const all = [
        ...tournament1Data,
        ...tournament2Data,
        ...tournament3Data
    ];

    // Simple random shuffle using fisher-yates
    for (let i = all.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [all[i], all[j]] = [all[j], all[i]];
    }

    // Take exactly 'size' participants
    return all.slice(0, size);
};

// Backward compatibility or quick lookups
export const getTournamentParticipants = (tournamentId) => {
    if (tournamentId === 1) return [...tournament1Data];
    if (tournamentId === 2) return [...tournament2Data];
    if (tournamentId === 3) return [...tournament3Data];
    if (tournamentId === "random") return createRandomTournament(128);
    return [];
};
`;

const finalFile = `// Auto-generated tournaments data with 3 brackets and random mode\n\n` + t1Str + '\n\n' + t2Str + '\n\n' + t3Str + '\n\n' + functionsStr;

fs.writeFileSync('src/data/tournaments.js', finalFile);
console.log(`B1: ${b1.length}, B2: ${b2.length}, B3: ${b3.length}`);
