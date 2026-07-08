import React, { useState, useEffect, useRef } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  SafeAreaView,
  Modal,
  Animated,
  ScrollView,
} from 'react-native';

// Cell values: 0 = open path | 1 = castle wall | 2 = fire trap | 3 = guard

const DIFFICULTY_SETTINGS = {
  easy: { rooms: 4, timeLimit: 90, trapChance: 0.25, braidChance: 0.15, cellSize: 40, scoreMultiplier: 5 },
  medium: { rooms: 5, timeLimit: 60, trapChance: 0.35, braidChance: 0.25, cellSize: 32, scoreMultiplier: 10 },
  hard: { rooms: 6, timeLimit: 45, trapChance: 0.5, braidChance: 0.35, cellSize: 24, scoreMultiplier: 18 },
};

// ---------- MAZE GENERATION (many visible paths, only ONE truly safe route) ----------
function generateMaze(difficulty) {
  const { rooms, timeLimit, trapChance, braidChance, cellSize } = DIFFICULTY_SETTINGS[difficulty];
  const R = rooms;
  const innerSize = 2 * R - 1;
  const size = innerSize + 2;

  const grid = Array.from({ length: size }, () => Array(size).fill(1));
  const roomRow = (r) => 2 * r + 1;
  const roomCol = (c) => 2 * c + 1;
  const visited = Array.from({ length: R }, () => Array(R).fill(false));

  function carve(r, c) {
    visited[r][c] = true;
    grid[roomRow(r)][roomCol(c)] = 0;

    const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
    for (let i = dirs.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [dirs[i], dirs[j]] = [dirs[j], dirs[i]];
    }

    for (const [dr, dc] of dirs) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr >= 0 && nr < R && nc >= 0 && nc < R && !visited[nr][nc]) {
        grid[roomRow(r) + dr][roomCol(c) + dc] = 0;
        carve(nr, nc);
      }
    }
  }
  carve(0, 0);

  const start = { row: roomRow(0), col: roomCol(0) };
  const exit = { row: roomRow(R - 1), col: roomCol(R - 1) };
  const key = (r, c) => `${r},${c}`;

  function bfsPath(blockedFn) {
    const prev = {};
    const seen = Array.from({ length: size }, () => Array(size).fill(false));
    const queue = [start];
    seen[start.row][start.col] = true;

    while (queue.length) {
      const cur = queue.shift();
      if (cur.row === exit.row && cur.col === exit.col) break;
      const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
      for (const [dr, dc] of dirs) {
        const nr = cur.row + dr;
        const nc = cur.col + dc;
        if (
          nr >= 0 && nr < size && nc >= 0 && nc < size &&
          !seen[nr][nc] && !blockedFn(nr, nc)
        ) {
          seen[nr][nc] = true;
          prev[key(nr, nc)] = cur;
          queue.push({ row: nr, col: nc });
        }
      }
    }

    if (!seen[exit.row][exit.col]) return null;
    const path = [];
    let cur = exit;
    while (cur) {
      path.unshift(cur);
      if (cur.row === start.row && cur.col === start.col) break;
      cur = prev[key(cur.row, cur.col)];
    }
    return path;
  }

  const truePathArr = bfsPath((r, c) => grid[r][c] === 1) || [];
  const truePath = new Set(truePathArr.map((p) => key(p.row, p.col)));

  for (let r = 0; r < R; r++) {
    for (let c = 0; c < R; c++) {
      if (c < R - 1) {
        const wallR = roomRow(r);
        const wallC = roomCol(c) + 1;
        if (grid[wallR][wallC] === 1 && Math.random() < braidChance) {
          const aOnPath = truePath.has(key(roomRow(r), roomCol(c)));
          const bOnPath = truePath.has(key(roomRow(r), roomCol(c + 1)));
          if (!(aOnPath && bOnPath)) grid[wallR][wallC] = 0;
        }
      }
      if (r < R - 1) {
        const wallR = roomRow(r) + 1;
        const wallC = roomCol(c);
        if (grid[wallR][wallC] === 1 && Math.random() < braidChance) {
          const aOnPath = truePath.has(key(roomRow(r), roomCol(c)));
          const bOnPath = truePath.has(key(roomRow(r + 1), roomCol(c)));
          if (!(aOnPath && bOnPath)) grid[wallR][wallC] = 0;
        }
      }
    }
  }

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const isOpen = grid[r][c] === 0;
      const onTruePath = truePath.has(key(r, c));
      if (isOpen && !onTruePath && Math.random() < trapChance) {
        grid[r][c] = Math.random() < 0.7 ? 2 : 3;
      }
    }
  }

  for (let guard = 0; guard < 40; guard++) {
    const found = bfsPath((r, c) => grid[r][c] === 1 || grid[r][c] === 2 || grid[r][c] === 3);
    if (!found) break;

    const isSameAsTrue =
      found.length === truePathArr.length &&
      found.every((p, i) => p.row === truePathArr[i].row && p.col === truePathArr[i].col);
    if (isSameAsTrue) break;

    const detourCell = found.find((p) => !truePath.has(key(p.row, p.col)));
    if (!detourCell) break;
    grid[detourCell.row][detourCell.col] = Math.random() < 0.7 ? 2 : 3;
  }

  return { grid, start, exit, cellSize, timeLimit };
}
// -------------------------------------------------------------------------

export default function Index() {
  const [difficulty, setDifficulty] = useState('medium');
  const [mazeData, setMazeData] = useState(null);
  const [playerPos, setPlayerPos] = useState({ row: 0, col: 0 });
  const [gameStatus, setGameStatus] = useState('idle'); // idle | playing | ended
  const [timeLeft, setTimeLeft] = useState(60);

  // --- Score tracking ---
  const [lastScore, setLastScore] = useState(0);
  const [highScore, setHighScore] = useState(0);

  const [modalVisible, setModalVisible] = useState(false);
  const [modalIcon, setModalIcon] = useState('');
  const [modalText, setModalText] = useState('');

  const timerRef = useRef(null);
  const popAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    return () => clearInterval(timerRef.current);
  }, []);

  useEffect(() => {
    if (modalVisible) {
      popAnim.setValue(0);
      Animated.spring(popAnim, {
        toValue: 1,
        friction: 5,
        tension: 90,
        useNativeDriver: true,
      }).start();
    }
  }, [modalVisible]);

  const showPopup = (icon, text) => {
    setModalIcon(icon);
    setModalText(text);
    setModalVisible(true);
  };

  // Called whenever the game ends, win or lose. Computes and stores score.
  const endGame = (icon, text, won) => {
    clearInterval(timerRef.current);
    setGameStatus('ended');

    const multiplier = DIFFICULTY_SETTINGS[difficulty].scoreMultiplier;
    const score = won ? timeLeft * multiplier : 0;

    setLastScore(score);
    setHighScore((prevHigh) => Math.max(prevHigh, score));

    showPopup(icon, text);
  };

  const handleStartGame = () => {
    const data = generateMaze(difficulty);
    setMazeData(data);
    setPlayerPos(data.start);
    setTimeLeft(data.timeLimit);
    setGameStatus('playing');
    setModalVisible(false);

    clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timerRef.current);
          endGame('⏰', "Time's up! Game Over", false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const handleExitGame = () => {
    clearInterval(timerRef.current);
    setGameStatus('idle');
    setMazeData(null);
    setModalVisible(false);
  };

  const closeModal = () => {
    setModalVisible(false);
    setGameStatus('idle');
  };

  const movePlayer = (rowChange, colChange) => {
    if (gameStatus !== 'playing' || !mazeData) return;

    const newRow = playerPos.row + rowChange;
    const newCol = playerPos.col + colChange;
    const { grid, exit } = mazeData;

    const outOfBounds =
      newRow < 0 || newRow >= grid.length || newCol < 0 || newCol >= grid[0].length;
    if (outOfBounds) return;

    const cellValue = grid[newRow][newCol];
    if (cellValue === 1) return;

    setPlayerPos({ row: newRow, col: newCol });

    if (cellValue === 2) {
      endGame('🔥', 'Caught by fire! Game Over', false);
      return;
    }
    if (cellValue === 3) {
      endGame('👹', 'Caught by a guard! Game Over', false);
      return;
    }

    if (newRow === exit.row && newCol === exit.col) {
      endGame('👑', 'Princess is set free!', true);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.centerWrap}>
        <Text style={styles.title}>👑 CASTLE ESCAPE 👑</Text>
        <View style={styles.titleUnderline} />

        <View style={styles.diffRow}>
          {['easy', 'medium', 'hard'].map((level) => (
            <TouchableOpacity
              key={level}
              disabled={gameStatus === 'playing'}
              onPress={() => setDifficulty(level)}
              style={[
                styles.diffBtn,
                difficulty === level && styles.diffBtnActive,
                gameStatus === 'playing' && styles.diffBtnDisabled,
              ]}
            >
              <Text
                style={[
                  styles.diffText,
                  difficulty === level && styles.diffTextActive,
                ]}
              >
                {level.charAt(0).toUpperCase() + level.slice(1)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.statRow}>
          <View style={styles.statPill}>
            <Text
              style={[styles.statText, timeLeft <= 10 && gameStatus === 'playing' && styles.statTextUrgent]}
            >
              ⏳ {timeLeft}s
            </Text>
          </View>
          <View style={styles.statPill}>
            <Text style={styles.statText}>🏆 {highScore}</Text>
          </View>
        </View>

        {mazeData ? (
          <View style={styles.mazeWrapper}>
            <Text style={styles.torch}>🔥</Text>
            <View>
              {mazeData.grid.map((row, rowIndex) => (
                <View key={rowIndex} style={styles.mazeRow}>
                  {row.map((cell, colIndex) => {
                    const isPlayer =
                      playerPos.row === rowIndex && playerPos.col === colIndex;
                    const isStart =
                      rowIndex === mazeData.start.row && colIndex === mazeData.start.col;
                    const isExit =
                      rowIndex === mazeData.exit.row && colIndex === mazeData.exit.col;
                    const size = mazeData.cellSize;

                    return (
                      <View
                        key={colIndex}
                        style={[
                          styles.cell,
                          { width: size, height: size },
                          cell === 1 ? styles.wallCell : styles.pathCell,
                          isStart && styles.startCell,
                          isExit && styles.exitCell,
                        ]}
                      >
                        {isExit && !isPlayer && <Text style={{ fontSize: size * 0.5 }}>🚪</Text>}
                        {isStart && !isPlayer && <Text style={{ fontSize: size * 0.42 }}>🏰</Text>}
                        {cell === 2 && !isPlayer && <Text style={{ fontSize: size * 0.45 }}>🔥</Text>}
                        {cell === 3 && !isPlayer && <Text style={{ fontSize: size * 0.45 }}>👹</Text>}
                        {isPlayer && <Text style={{ fontSize: size * 0.5 }}>👸</Text>}
                      </View>
                    );
                  })}
                </View>
              ))}
            </View>
            <Text style={styles.torch}>🔥</Text>
          </View>
        ) : (
          <View style={styles.mazePlaceholder}>
            <Text style={styles.placeholderText}>Choose a difficulty and press Start</Text>
          </View>
        )}

        <View style={styles.controlsArea}>
          {gameStatus === 'playing' ? (
            <View style={styles.dpad}>
              <TouchableOpacity style={[styles.controlBtn, styles.dpadUp]} onPress={() => movePlayer(-1, 0)}>
                <Text style={styles.controlText}>▲</Text>
              </TouchableOpacity>
              <View style={styles.dpadMiddleRow}>
                <TouchableOpacity style={[styles.controlBtn, styles.dpadLeft]} onPress={() => movePlayer(0, -1)}>
                  <Text style={styles.controlText}>◀</Text>
                </TouchableOpacity>
                <View style={styles.dpadCenter}>
                  <Text style={styles.crest}>🛡️</Text>
                </View>
                <TouchableOpacity style={[styles.controlBtn, styles.dpadRight]} onPress={() => movePlayer(0, 1)}>
                  <Text style={styles.controlText}>▶</Text>
                </TouchableOpacity>
              </View>
              <TouchableOpacity style={[styles.controlBtn, styles.dpadDown]} onPress={() => movePlayer(1, 0)}>
                <Text style={styles.controlText}>▼</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.dpadPlaceholder} />
          )}
        </View>

        <View style={styles.buttonRow}>
          <TouchableOpacity style={styles.startButton} onPress={handleStartGame}>
            <Text style={styles.buttonText}>Start Game</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.exitButton} onPress={handleExitGame}>
            <Text style={styles.buttonText}>Exit</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      <Modal transparent visible={modalVisible} animationType="fade" onRequestClose={closeModal}>
        <View style={styles.modalOverlay}>
          <Animated.View style={[styles.modalBox, { transform: [{ scale: popAnim }] }]}>
            <Text style={styles.modalIcon}>{modalIcon}</Text>
            <Text style={styles.modalText}>{modalText}</Text>

            <View style={styles.scoreBox}>
              <Text style={styles.scoreLabel}>SCORE</Text>
              <Text style={styles.scoreValue}>{lastScore}</Text>
            </View>

            <View style={styles.highScoreRow}>
              <Text style={styles.highScoreText}>🏆 Best Score: {highScore}</Text>
            </View>

            <TouchableOpacity style={styles.modalButton} onPress={closeModal}>
              <Text style={styles.modalButtonText}>OK</Text>
            </TouchableOpacity>
          </Animated.View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#1a1420' },
  centerWrap: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: '#f0c674',
    letterSpacing: 1,
    textShadowColor: 'rgba(240,198,116,0.5)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 8,
  },
  titleUnderline: {
    width: 50,
    height: 3,
    backgroundColor: '#f0c674',
    borderRadius: 2,
    marginTop: 4,
    marginBottom: 8,
  },

  diffRow: { flexDirection: 'row', gap: 8, marginBottom: 8 },
  diffBtn: {
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#4a3a5a',
    backgroundColor: '#2a2035',
  },
  diffBtnActive: { backgroundColor: '#f0c674', borderColor: '#f0c674' },
  diffBtnDisabled: { opacity: 0.5 },
  diffText: { color: '#c0a8d0', fontSize: 12, fontWeight: '700' },
  diffTextActive: { color: '#1a1420' },

  statRow: { flexDirection: 'row', gap: 8, marginBottom: 8 },
  statPill: {
    backgroundColor: '#2a2035',
    paddingHorizontal: 14,
    paddingVertical: 4,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#4a3a5a',
  },
  statText: { color: '#f0c674', fontSize: 14, fontWeight: '700' },
  statTextUrgent: { color: '#ff5c5c' },

  mazeWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 6,
    backgroundColor: '#241a2e',
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#5a4a3a',
    marginBottom: 12,
    gap: 6,
  },
  mazePlaceholder: {
    width: 260,
    height: 180,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#5a4a3a',
    backgroundColor: '#241a2e',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
    paddingHorizontal: 16,
  },
  placeholderText: { color: '#8a7a95', fontSize: 13, textAlign: 'center' },
  torch: { fontSize: 18 },
  mazeRow: { flexDirection: 'row' },
  cell: { borderWidth: 0.5, borderColor: '#332840', alignItems: 'center', justifyContent: 'center' },
  pathCell: { backgroundColor: '#2e2438' },
  wallCell: { backgroundColor: '#c9a876', borderColor: '#8b6f47' },
  startCell: { backgroundColor: '#2a3a2e' },
  exitCell: { backgroundColor: '#3a2e1a' },

  controlsArea: { height: 140, alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
  dpadPlaceholder: { height: 140 },
  dpad: { alignItems: 'center' },
  dpadMiddleRow: { flexDirection: 'row', alignItems: 'center' },
  dpadCenter: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  crest: { fontSize: 20, opacity: 0.6 },
  controlBtn: {
    width: 48,
    height: 48,
    backgroundColor: '#2a2035',
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#f0c674',
  },
  dpadUp: { marginBottom: 6 },
  dpadDown: { marginTop: 6 },
  dpadLeft: { marginRight: 6 },
  dpadRight: { marginLeft: 6 },
  controlText: { color: '#f0c674', fontSize: 16 },

  buttonRow: { flexDirection: 'row', gap: 12, marginTop: 4 },
  startButton: { backgroundColor: '#f0c674', paddingVertical: 10, paddingHorizontal: 26, borderRadius: 22 },
  exitButton: { backgroundColor: '#c0392b', paddingVertical: 10, paddingHorizontal: 26, borderRadius: 22 },
  buttonText: { color: '#1a1420', fontSize: 15, fontWeight: '700' },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.65)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalBox: {
    backgroundColor: '#241a2e',
    borderRadius: 20,
    paddingVertical: 26,
    paddingHorizontal: 30,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#f0c674',
    minWidth: 250,
  },
  modalIcon: { fontSize: 44, marginBottom: 8 },
  modalText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 14,
  },
  scoreBox: {
    alignItems: 'center',
    backgroundColor: '#1a1420',
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 30,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#4a3a5a',
  },
  scoreLabel: {
    color: '#c0a8d0',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 2,
  },
  scoreValue: {
    color: '#f0c674',
    fontSize: 30,
    fontWeight: '900',
  },
  highScoreRow: {
    marginBottom: 16,
  },
  highScoreText: {
    color: '#00d9a5',
    fontSize: 14,
    fontWeight: '700',
  },
  modalButton: {
    backgroundColor: '#f0c674',
    paddingVertical: 10,
    paddingHorizontal: 34,
    borderRadius: 20,
  },
  modalButtonText: { color: '#1a1420', fontSize: 15, fontWeight: '700' },
});