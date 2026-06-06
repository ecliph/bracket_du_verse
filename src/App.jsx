import { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Undo2, Shuffle, Trophy, Home, Sparkles, Instagram } from 'lucide-react';
import confetti from 'canvas-confetti';
import { tournament1, tournament2, getImagePath, getParticipantData } from './data/tournaments';
import './index.css';

function App() {
    const [selectedTournament, setSelectedTournament] = useState(null);
    const [participants, setParticipants] = useState([]);
    const [currentRound, setCurrentRound] = useState([]);
    const [currentMatchIndex, setCurrentMatchIndex] = useState(0);
    const [history, setHistory] = useState([]);
    const [matchHistory, setMatchHistory] = useState([]);
    const [winner, setWinner] = useState(null);

    // Initialize tournament
    const startTournament = (tournamentNumber) => {
        const data = tournamentNumber === 1 ? tournament1 : tournament2;
        setSelectedTournament(tournamentNumber);
        setParticipants(data);
        setCurrentRound(data);
        setCurrentMatchIndex(0);
        setHistory([]);
        setMatchHistory([]);
        setWinner(null);
    };

    // Shuffle remaining participants
    const shuffleParticipants = () => {
        const shuffled = [...currentRound].sort(() => Math.random() - 0.5);
        setCurrentRound(shuffled);
        setCurrentMatchIndex(0);
    };

    // Get current match - memoized to prevent recalculation
    const currentMatch = useMemo(() => {
        if (currentMatchIndex * 2 + 1 >= currentRound.length) return null;
        return [
            currentRound[currentMatchIndex * 2],
            currentRound[currentMatchIndex * 2 + 1]
        ];
    }, [currentRound, currentMatchIndex]);

    // Handle vote with proper state batching
    const handleVote = (winnerName) => {
        if (!currentMatch) return;

        const loserName = currentMatch[0] === winnerName ? currentMatch[1] : currentMatch[0];
        const roundNumber = Math.ceil(Math.log2(participants.length)) - Math.ceil(Math.log2(currentRound.length)) + 1;

        // Create new match record
        const newMatch = {
            winner: winnerName,
            loser: loserName,
            round: roundNumber
        };

        // Save state for undo
        const newHistory = [...history, {
            currentRound: [...currentRound],
            currentMatchIndex,
            matchHistory: [...matchHistory]
        }];

        const newMatchHistory = [...matchHistory, newMatch];
        const nextMatchIndex = currentMatchIndex + 1;
        const totalMatchesInRound = Math.floor(currentRound.length / 2);

        // Batch all state updates together
        setHistory(newHistory);
        setMatchHistory(newMatchHistory);

        // Check if round is complete
        if (nextMatchIndex >= totalMatchesInRound) {
            // Collect winners from this round
            const winners = newMatchHistory
                .slice(-totalMatchesInRound)
                .map(m => m.winner);

            if (winners.length === 1) {
                // Tournament complete
                setWinner(winners[0]);
                setTimeout(() => triggerVictory(), 100);
            } else {
                // Start next round
                setCurrentRound(winners);
                setCurrentMatchIndex(0);
            }
        } else {
            // Move to next match
            setCurrentMatchIndex(nextMatchIndex);
        }
    };

    // Undo last action
    const undo = () => {
        if (history.length === 0) return;

        const lastState = history[history.length - 1];
        setCurrentRound(lastState.currentRound);
        setCurrentMatchIndex(lastState.currentMatchIndex);
        setMatchHistory(lastState.matchHistory);
        setHistory(history.slice(0, -1));
        setWinner(null);
    };

    // Victory animation
    const triggerVictory = () => {
        const duration = 3000;
        const end = Date.now() + duration;

        const frame = () => {
            confetti({
                particleCount: 7,
                angle: 60,
                spread: 55,
                origin: { x: 0 },
                colors: ['#a855f7', '#ec4899', '#3b82f6']
            });
            confetti({
                particleCount: 7,
                angle: 120,
                spread: 55,
                origin: { x: 1 },
                colors: ['#a855f7', '#ec4899', '#3b82f6']
            });

            if (Date.now() < end) {
                requestAnimationFrame(frame);
            }
        };
        frame();
    };

    // Reset to home
    const goHome = () => {
        setSelectedTournament(null);
        setWinner(null);
    };

    const roundNumber = Math.ceil(Math.log2(participants.length)) - Math.ceil(Math.log2(currentRound.length)) + 1;
    const totalRounds = Math.ceil(Math.log2(participants.length));
    const totalMatchesInRound = Math.floor(currentRound.length / 2);

    // Home Screen
    if (!selectedTournament) {
        return (
            <div className="min-h-screen flex items-center justify-center p-8">
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="text-center"
                >
                    <motion.h1
                        className="text-7xl font-bold mb-4 bg-gradient-to-r from-cyber-purple via-cyber-pink to-cyber-blue bg-clip-text text-transparent"
                        style={{ backgroundSize: '200% 200%' }}
                        animate={{
                            backgroundPosition: ['0% 50%', '100% 50%', '0% 50%'],
                        }}
                        transition={{ duration: 5, repeat: Infinity }}
                    >
                        CYBER BRACKET
                    </motion.h1>
                    <p className="text-2xl text-gray-400 mb-12">Choisissez votre tournoi</p>

                    <div className="flex gap-8 justify-center">
                        <motion.button
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            onClick={() => startTournament(1)}
                            className="glass-card neon-border p-12 w-80 hover:bg-white/10 transition-all"
                        >
                            <Trophy className="w-16 h-16 mx-auto mb-4 text-cyber-purple" />
                            <h2 className="text-3xl font-bold mb-2">TOURNOI 1</h2>
                            <p className="text-gray-400">128 Participantes</p>
                        </motion.button>

                        <motion.button
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            onClick={() => startTournament(2)}
                            className="glass-card neon-border p-12 w-80 hover:bg-white/10 transition-all"
                        >
                            <Trophy className="w-16 h-16 mx-auto mb-4 text-cyber-pink" />
                            <h2 className="text-3xl font-bold mb-2">TOURNOI 2</h2>
                            <p className="text-gray-400">128 Participantes</p>
                        </motion.button>
                    </div>
                </motion.div>
            </div>
        );
    }

    // Winner Screen
    if (winner) {
        const winnerData = getParticipantData(winner, selectedTournament);

        return (
            <div className="min-h-screen flex items-center justify-center p-8">
                <motion.div
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="text-center max-w-6xl w-full"
                >
                    <motion.div
                        animate={{ rotate: [0, 5, -5, 0] }}
                        transition={{ duration: 0.5, repeat: 3 }}
                    >
                        <Sparkles className="w-24 h-24 mx-auto mb-6 text-yellow-400" />
                    </motion.div>

                    <h1 className="text-6xl font-bold mb-8 bg-gradient-to-r from-yellow-400 via-cyber-pink to-cyber-purple bg-clip-text text-transparent">
                        VICTOIRE !
                    </h1>

                    <motion.div
                        initial={{ y: 20, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        transition={{ delay: 0.3 }}
                        className="glass-card neon-border p-8 mb-8"
                    >
                        <img
                            src={getImagePath(winner, selectedTournament)}
                            alt={winner}
                            className="w-64 h-64 object-cover rounded-2xl mx-auto mb-4 border-4 border-yellow-400 animate-glow"
                            onError={(e) => {
                                e.target.style.display = 'none';
                            }}
                        />
                        <h2 className="text-4xl font-bold text-yellow-400 mb-4">{winner}</h2>

                        {winnerData.link && (
                            <a
                                href={winnerData.link}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-purple-600 to-pink-600 rounded-xl hover:from-pink-600 hover:to-purple-600 transition-all transform hover:scale-105"
                            >
                                <Instagram className="w-5 h-5" />
                                Voir le profil
                            </a>
                        )}
                    </motion.div>

                    <motion.div
                        initial={{ y: 20, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        transition={{ delay: 0.6 }}
                        className="glass-card p-6 mb-8"
                    >
                        <h3 className="text-2xl font-bold mb-4 text-cyber-purple">Historique des Matchs</h3>
                        <div className="max-h-96 overflow-y-auto">
                            <table className="w-full text-left">
                                <thead className="sticky top-0 bg-cyber-dark">
                                    <tr className="border-b border-cyber-purple/30">
                                        <th className="p-3">Round</th>
                                        <th className="p-3">Gagnante</th>
                                        <th className="p-3">Éliminée</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {matchHistory.map((match, i) => (
                                        <tr key={i} className="border-b border-white/5 hover:bg-white/5">
                                            <td className="p-3 text-cyber-purple font-bold">R{match.round}</td>
                                            <td className="p-3 text-green-400">{match.winner}</td>
                                            <td className="p-3 text-red-400">{match.loser}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </motion.div>

                    <div className="flex gap-4 justify-center">
                        <button onClick={goHome} className="btn-cyber flex items-center gap-2">
                            <Home className="w-5 h-5" />
                            Retour à l'accueil
                        </button>
                        <button onClick={() => startTournament(selectedTournament)} className="btn-cyber flex items-center gap-2">
                            <Trophy className="w-5 h-5" />
                            Recommencer
                        </button>
                    </div>
                </motion.div>
            </div>
        );
    }

    // Tournament Screen
    return (
        <div className="min-h-screen p-8">
            {/* Header */}
            <div className="max-w-6xl mx-auto mb-8">
                <div className="flex justify-between items-center mb-6">
                    <div>
                        <h1 className="text-4xl font-bold bg-gradient-to-r from-cyber-purple to-cyber-pink bg-clip-text text-transparent">
                            TOURNOI {selectedTournament}
                        </h1>
                        <p className="text-gray-400 mt-2">
                            Round {roundNumber}/{totalRounds} • Match {currentMatchIndex + 1}/{totalMatchesInRound}
                        </p>
                    </div>

                    <div className="flex gap-4">
                        <button
                            onClick={undo}
                            disabled={history.length === 0}
                            className="glass-card px-6 py-3 rounded-xl flex items-center gap-2 hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed transition-all border border-cyber-purple/30"
                        >
                            <Undo2 className="w-5 h-5" />
                            UNDO
                        </button>

                        <button
                            onClick={shuffleParticipants}
                            className="glass-card px-6 py-3 rounded-xl flex items-center gap-2 hover:bg-white/10 transition-all border border-cyber-pink/30"
                        >
                            <Shuffle className="w-5 h-5" />
                            SHUFFLE
                        </button>

                        <button
                            onClick={goHome}
                            className="glass-card px-6 py-3 rounded-xl flex items-center gap-2 hover:bg-white/10 transition-all border border-cyber-blue/30"
                        >
                            <Home className="w-5 h-5" />
                            HOME
                        </button>
                    </div>
                </div>

                {/* Progress Bar */}
                <div className="glass-card p-4 rounded-xl">
                    <div className="flex justify-between text-sm mb-2">
                        <span>Progression</span>
                        <span>{matchHistory.length}/{participants.length - 1} matchs complétés</span>
                    </div>
                    <div className="h-2 bg-white/10 rounded-full overflow-hidden">
                        <motion.div
                            className="h-full bg-gradient-to-r from-cyber-purple to-cyber-pink"
                            initial={{ width: 0 }}
                            animate={{ width: `${(matchHistory.length / (participants.length - 1)) * 100}%` }}
                            transition={{ duration: 0.5 }}
                        />
                    </div>
                </div>
            </div>

            {/* Match Display */}
            {currentMatch && (
                <AnimatePresence mode="wait">
                    <motion.div
                        key={`r${roundNumber}-m${currentMatchIndex}`}
                        initial={{ opacity: 0, x: 100 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -100 }}
                        transition={{ duration: 0.3 }}
                        className="max-w-6xl mx-auto"
                    >
                        <div className="grid grid-cols-2 gap-8">
                            {currentMatch.map((participant, idx) => {
                                const participantData = getParticipantData(participant, selectedTournament);

                                return (
                                    <motion.div
                                        key={`${participant}-${idx}`}
                                        whileHover={{ scale: 1.02, y: -5 }}
                                        className="glass-card neon-border p-8 rounded-3xl hover:bg-white/10 transition-all group"
                                    >
                                        <button
                                            onClick={() => handleVote(participant)}
                                            className="w-full"
                                        >
                                            <div className="relative overflow-hidden rounded-2xl mb-6">
                                                <img
                                                    src={getImagePath(participant, selectedTournament)}
                                                    alt={participant}
                                                    className="w-full h-96 object-cover group-hover:scale-110 transition-transform duration-500"
                                                    onError={(e) => {
                                                        e.target.style.display = 'none';
                                                    }}
                                                />
                                                <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                                            </div>

                                            <h3 className="text-3xl font-bold text-center group-hover:text-cyber-purple transition-colors mb-4">
                                                {participant}
                                            </h3>
                                        </button>

                                        {/* Social Link Button */}
                                        {participantData.link && (
                                            <a
                                                href={participantData.link}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                onClick={(e) => e.stopPropagation()}
                                                className="flex items-center justify-center gap-2 w-full px-4 py-3 bg-gradient-to-r from-purple-600 to-pink-600 rounded-xl hover:from-pink-600 hover:to-purple-600 transition-all transform hover:scale-105 text-sm font-semibold"
                                            >
                                                <Instagram className="w-4 h-4" />
                                                {participantData.link.includes('instagram') ? 'Instagram' : 'TikTok'}
                                            </a>
                                        )}
                                    </motion.div>
                                );
                            })}
                        </div>

                        <div className="text-center mt-8">
                            <p className="text-2xl font-bold text-gray-400">VS</p>
                        </div>
                    </motion.div>
                </AnimatePresence>
            )}
        </div>
    );
}

export default App;
