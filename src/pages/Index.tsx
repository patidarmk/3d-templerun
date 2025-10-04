"use client";

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Play, Pause, RotateCcw, Trophy } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { MadeWithApplaa } from '@/components/made-with-applaa';

interface GameState {
  isPlaying: boolean;
  isPaused: boolean;
  score: number;
  coins: number;
  speed: number;
  playerLane: number; // 0, 1, 2 (left, center, right)
  distance: number;
}

interface Obstacle {
  x: number;
  y: number;
  width: number;
  height: number;
  type: 'barrier' | 'coin' | 'powerup';
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
}

const TempleRunGame = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number>();
  const [gameState, setGameState] = useState<GameState>({
    isPlaying: false,
    isPaused: false,
    score: 0,
    coins: 0,
    speed: 5,
    playerLane: 1,
    distance: 0
  });
  
  const [obstacles, setObstacles] = useState<Obstacle[]>([]);
  const [particles, setParticles] = useState<Particle[]>([]);
  const [highScore, setHighScore] = useState(0);

  // Game constants
  const CANVAS_WIDTH = 800;
  const CANVAS_HEIGHT = 600;
  const LANES = 3;
  const LANE_WIDTH = CANVAS_WIDTH / LANES;
  const PLAYER_SIZE = 40;
  const PLAYER_Y = CANVAS_HEIGHT - 100;

  // Initialize canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    canvas.width = CANVAS_WIDTH;
    canvas.height = CANVAS_HEIGHT;
  }, []);

  // Load high score from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('temple-run-highscore');
    if (saved) {
      setHighScore(parseInt(saved));
    }
  }, []);

  // Game loop
  const gameLoop = useCallback(() => {
    if (!gameState.isPlaying || gameState.isPaused) return;

    // Update game state
    setGameState(prev => ({
      ...prev,
      distance: prev.distance + prev.speed * 0.1,
      speed: Math.min(prev.speed + 0.001, 15)
    }));

    // Update obstacles
    setObstacles(prev => {
      const updated = prev.map(obstacle => ({
        ...obstacle,
        y: obstacle.y + gameState.speed
      })).filter(obstacle => obstacle.y < CANVAS_HEIGHT + 100);

      // Add new obstacles
      if (Math.random() < 0.02) {
        const lane = Math.floor(Math.random() * LANES);
        const type = Math.random() < 0.3 ? 'coin' : 'barrier';
        updated.push({
          x: lane * LANE_WIDTH + LANE_WIDTH / 2 - 20,
          y: -50,
          width: type === 'coin' ? 30 : 40,
          height: type === 'coin' ? 30 : 60,
          type
        });
      }

      return updated;
    });

    // Check collisions
    checkCollisions();

    // Update particles
    setParticles(prev => 
      prev.map(particle => ({
        ...particle,
        x: particle.x + particle.vx,
        y: particle.y + particle.vy,
        life: particle.life - 1
      })).filter(particle => particle.life > 0)
    );

    draw();
    animationRef.current = requestAnimationFrame(gameLoop);
  }, [gameState]);

  // Check collisions
  const checkCollisions = () => {
    const playerX = gameState.playerLane * LANE_WIDTH + LANE_WIDTH / 2 - PLAYER_SIZE / 2;
    
    obstacles.forEach((obstacle, index) => {
      const playerRect = {
        x: playerX,
        y: PLAYER_Y,
        width: PLAYER_SIZE,
        height: PLAYER_SIZE
      };

      const obstacleRect = {
        x: obstacle.x,
        y: obstacle.y,
        width: obstacle.width,
        height: obstacle.height
      };

      if (isColliding(playerRect, obstacleRect)) {
        if (obstacle.type === 'coin') {
          setGameState(prev => ({ ...prev, coins: prev.coins + 1, score: prev.score + 10 }));
          setObstacles(prev => prev.filter((_, i) => i !== index));
          createParticles(obstacle.x + obstacle.width / 2, obstacle.y + obstacle.height / 2, '#FFD700');
        } else if (obstacle.type === 'barrier') {
          gameOver();
        }
      }
    });
  };

  // Collision detection
  const isColliding = (rect1: any, rect2: any) => {
    return rect1.x < rect2.x + rect2.width &&
           rect1.x + rect1.width > rect2.x &&
           rect1.y < rect2.y + rect2.height &&
           rect1.y + rect1.height > rect2.y;
  };

  // Create particle effects
  const createParticles = (x: number, y: number, color: string) => {
    const newParticles: Particle[] = [];
    for (let i = 0; i < 10; i++) {
      newParticles.push({
        x,
        y,
        vx: (Math.random() - 0.5) * 8,
        vy: (Math.random() - 0.5) * 8,
        life: 30,
        maxLife: 30
      });
    }
    setParticles(prev => [...prev, ...newParticles]);
  };

  // Draw game
  const draw = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Clear canvas
    ctx.fillStyle = '#1a1a2e';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Draw temple background pattern
    drawTempleBackground(ctx);

    // Draw lanes
    ctx.strokeStyle = '#444';
    ctx.lineWidth = 2;
    for (let i = 1; i < LANES; i++) {
      ctx.beginPath();
      ctx.moveTo(i * LANE_WIDTH, 0);
      ctx.lineTo(i * LANE_WIDTH, CANVAS_HEIGHT);
      ctx.stroke();
    }

    // Draw obstacles
    obstacles.forEach(obstacle => {
      if (obstacle.type === 'barrier') {
        ctx.fillStyle = '#8B4513';
        ctx.fillRect(obstacle.x, obstacle.y, obstacle.width, obstacle.height);
        ctx.strokeStyle = '#654321';
        ctx.lineWidth = 2;
        ctx.strokeRect(obstacle.x, obstacle.y, obstacle.width, obstacle.height);
      } else if (obstacle.type === 'coin') {
        ctx.fillStyle = '#FFD700';
        ctx.beginPath();
        ctx.arc(obstacle.x + obstacle.width / 2, obstacle.y + obstacle.height / 2, obstacle.width / 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#FFA500';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    });

    // Draw player
    drawPlayer(ctx);

    // Draw particles
    particles.forEach(particle => {
      const alpha = particle.life / particle.maxLife;
      ctx.fillStyle = `rgba(255, 215, 0, ${alpha})`;
      ctx.beginPath();
      ctx.arc(particle.x, particle.y, 3, 0, Math.PI * 2);
      ctx.fill();
    });

    // Draw UI
    drawUI(ctx);
  };

  // Draw temple background
  const drawTempleBackground = (ctx: CanvasRenderingContext2D) => {
    // Draw stone texture pattern
    ctx.fillStyle = '#2c2c54';
    for (let y = 0; y < CANVAS_HEIGHT; y += 40) {
      for (let x = 0; x < CANVAS_WIDTH; x += 40) {
        if ((x + y) % 80 === 0) {
          ctx.fillRect(x, y, 38, 38);
        }
      }
    }
  };

  // Draw player character
  const drawPlayer = (ctx: CanvasRenderingContext2D) => {
    const playerX = gameState.playerLane * LANE_WIDTH + LANE_WIDTH / 2 - PLAYER_SIZE / 2;
    
    // Player body
    ctx.fillStyle = '#8B4513';
    ctx.fillRect(playerX, PLAYER_Y, PLAYER_SIZE, PLAYER_SIZE);
    
    // Player details (simple character)
    ctx.fillStyle = '#D2691E';
    ctx.fillRect(playerX + 5, PLAYER_Y + 5, PLAYER_SIZE - 10, 15); // Head
    ctx.fillStyle = '#654321';
    ctx.fillRect(playerX + 10, PLAYER_Y + 25, PLAYER_SIZE - 20, 15); // Body
  };

  // Draw UI
  const drawUI = (ctx: CanvasRenderingContext2D) => {
    ctx.fillStyle = '#FFF';
    ctx.font = 'bold 20px Arial';
    ctx.fillText(`Score: ${gameState.score}`, 20, 30);
    ctx.fillText(`Coins: ${gameState.coins}`, 20, 60);
    ctx.fillText(`Distance: ${Math.floor(gameState.distance)}m`, 20, 90);
    ctx.fillText(`Speed: ${gameState.speed.toFixed(1)}`, 20, 120);
  };

  // Start game
  const startGame = () => {
    setGameState({
      isPlaying: true,
      isPaused: false,
      score: 0,
      coins: 0,
      speed: 5,
      playerLane: 1,
      distance: 0
    });
    setObstacles([]);
    setParticles([]);
  };

  // Pause/Resume game
  const togglePause = () => {
    setGameState(prev => ({ ...prev, isPaused: !prev.isPaused }));
  };

  // Game over
  const gameOver = () => {
    setGameState(prev => ({ ...prev, isPlaying: false }));
    
    if (gameState.score > highScore) {
      setHighScore(gameState.score);
      localStorage.setItem('temple-run-highscore', gameState.score.toString());
    }
  };

  // Handle keyboard input
  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      if (!gameState.isPlaying || gameState.isPaused) return;

      switch (e.key) {
        case 'ArrowLeft':
        case 'a':
        case 'A':
          setGameState(prev => ({
            ...prev,
            playerLane: Math.max(0, prev.playerLane - 1)
          }));
          break;
        case 'ArrowRight':
        case 'd':
        case 'D':
          setGameState(prev => ({
            ...prev,
            playerLane: Math.min(LANES - 1, prev.playerLane + 1)
          }));
          break;
        case ' ':
          e.preventDefault();
          togglePause();
          break;
      }
    };

    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, [gameState.isPlaying, gameState.isPaused]);

  // Start game loop
  useEffect(() => {
    if (gameState.isPlaying && !gameState.isPaused) {
      animationRef.current = requestAnimationFrame(gameLoop);
    }
    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [gameLoop, gameState.isPlaying, gameState.isPaused]);

  return (
    <div className="min-h-screen bg-gradient-to-b from-amber-900 to-amber-800 p-4">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="text-center mb-6">
          <h1 className="text-4xl font-bold text-amber-100 mb-2">Temple Run</h1>
          <p className="text-amber-200">Escape the ancient temple! Use A/D or Arrow keys to move.</p>
        </div>

        {/* Game Stats */}
        <div className="flex justify-center gap-4 mb-4">
          <Card className="bg-amber-700 border-amber-600 p-3">
            <div className="text-center">
              <div className="text-amber-100 text-sm">High Score</div>
              <div className="text-2xl font-bold text-white">{highScore}</div>
            </div>
          </Card>
          <Card className="bg-amber-700 border-amber-600 p-3">
            <div className="text-center">
              <div className="text-amber-100 text-sm">Current Score</div>
              <div className="text-2xl font-bold text-white">{gameState.score}</div>
            </div>
          </Card>
          <Card className="bg-amber-700 border-amber-600 p-3">
            <div className="text-center">
              <div className="text-amber-100 text-sm">Coins</div>
              <div className="text-2xl font-bold text-yellow-300">{gameState.coins}</div>
            </div>
          </Card>
        </div>

        {/* Game Canvas */}
        <div className="flex justify-center mb-4">
          <Card className="bg-gray-900 p-4 border-amber-600">
            <canvas
              ref={canvasRef}
              className="border-2 border-amber-600 rounded-lg"
              style={{ maxWidth: '100%', height: 'auto' }}
            />
          </Card>
        </div>

        {/* Controls */}
        <div className="flex justify-center gap-4 mb-6">
          {!gameState.isPlaying ? (
            <Button
              onClick={startGame}
              className="bg-green-600 hover:bg-green-700 text-white px-6 py-3"
            >
              <Play className="w-5 h-5 mr-2" />
              Start Game
            </Button>
          ) : (
            <>
              <Button
                onClick={togglePause}
                className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3"
              >
                {gameState.isPaused ? <Play className="w-5 h-5 mr-2" /> : <Pause className="w-5 h-5 mr-2" />}
                {gameState.isPaused ? 'Resume' : 'Pause'}
              </Button>
              <Button
                onClick={startGame}
                className="bg-orange-600 hover:bg-orange-700 text-white px-6 py-3"
              >
                <RotateCcw className="w-5 h-5 mr-2" />
                Restart
              </Button>
            </>
          )}
        </div>

        {/* Instructions */}
        <Card className="bg-amber-700 border-amber-600 p-4 mb-4">
          <h3 className="text-amber-100 font-bold mb-2 flex items-center">
            <Trophy className="w-5 h-5 mr-2" />
            How to Play
          </h3>
          <div className="text-amber-200 space-y-1">
            <p>• Use A/D keys or Arrow Left/Right to move between lanes</p>
            <p>• Collect golden coins to increase your score</p>
            <p>• Avoid brown barriers or the game ends</p>
            <p>• Press SPACE to pause/resume</p>
            <p>• The game gets faster as you progress!</p>
          </div>
        </Card>

        <MadeWithApplaa />
      </div>
    </div>
  );
};

export default TempleRunGame;