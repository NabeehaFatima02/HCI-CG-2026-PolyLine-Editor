import { useCallback, useEffect, useRef, useState } from 'react';
import './App.css';

const MAX_POLYLINES = 100;
const HIT_RADIUS = 15;
const MOOD_THEMES = {
  '😞': {
    name: 'Blue Mood',
    line: '#6E7FA8',
    pointBorder: '#506489',
    selectedFill: '#506489',
    selectedBorder: '#32435F',
    halo: 'rgba(80, 100, 137, 0.24)',
    canvasClass: 'mood-sad',
  },
  '😐': {
    name: 'Graphite Mood',
    line: '#6F6B78',
    pointBorder: '#53505B',
    selectedFill: '#53505B',
    selectedBorder: '#302D36',
    halo: 'rgba(83, 80, 91, 0.24)',
    canvasClass: 'mood-neutral',
  },
  '😊': {
    name: 'Cheerful Mood',
    line: '#FF6FAE',
    pointBorder: '#D94D9D',
    selectedFill: '#FF6FAE',
    selectedBorder: '#8A1D57',
    halo: 'rgba(255, 111, 174, 0.24)',
    canvasClass: 'mood-happy',
  },
  '😄': {
    name: 'Sunny Mood',
    line: '#FF9E57',
    pointBorder: '#D6782C',
    selectedFill: '#FF9E57',
    selectedBorder: '#9C4F14',
    halo: 'rgba(255, 158, 87, 0.26)',
    canvasClass: 'mood-bright',
  },
  '🤩': {
    name: 'Neon Mood',
    line: '#8C63FF',
    pointBorder: '#6C41EC',
    selectedFill: '#8C63FF',
    selectedBorder: '#3F219F',
    halo: 'rgba(140, 99, 255, 0.3)',
    canvasClass: 'mood-neon',
  },
};
const MOOD_PRESETS = {
  '😞': [
    { key: 'raindrop', label: 'Raindrop', emoji: '💧' },
    { key: 'wave', label: 'Wave', emoji: '〰️' },
    { key: 'cloud', label: 'Cloud', emoji: '☁️' },
  ],
  '😐': [
    { key: 'rectangle', label: 'Rectangle', emoji: '▭' },
    { key: 'diamond', label: 'Diamond', emoji: '🔷' },
    { key: 'zigzag', label: 'Zigzag', emoji: '⚡' },
  ],
  '😊': [
    { key: 'house', label: 'Tiny house', emoji: '🏠' },
    { key: 'star', label: 'Star', emoji: '⭐' },
    { key: 'heart', label: 'Heart', emoji: '❤️' },
  ],
  '😄': [
    { key: 'sun', label: 'Sun', emoji: '☀️' },
    { key: 'kite', label: 'Kite', emoji: '🪁' },
    { key: 'flower', label: 'Flower', emoji: '🌼' },
  ],
  '🤩': [
    { key: 'burst', label: 'Burst', emoji: '💥' },
    { key: 'crown', label: 'Crown', emoji: '👑' },
    { key: 'gem', label: 'Gem', emoji: '💎' },
  ],
};

function getSuggestionCopy(mood, polylinesCount, presets) {
  if (polylinesCount === 0) {
    return {
      title: 'Fresh Canvas',
      body: `Start with ${presets[0].label.toLowerCase()} to set the mood of your scene.`,
      recommended: presets[0],
    };
  }

  if (polylinesCount === 1) {
    return {
      title: 'Build the Scene',
      body: `Pair your first drawing with ${presets[1].label.toLowerCase()} for a stronger composition.`,
      recommended: presets[1],
    };
  }

  if (mood === '🤩') {
    return {
      title: 'Turn Up the Drama',
      body: `Add ${presets[2].label.toLowerCase()} to make the canvas feel more energetic.`,
      recommended: presets[2],
    };
  }

  return {
    title: 'Suggested Next Move',
    body: `Try ${presets[polylinesCount % presets.length].label.toLowerCase()} to balance the current drawing.`,
    recommended: presets[polylinesCount % presets.length],
  };
}

function getAssistantState({ mode, activePolyIdx, dragTarget, presetTarget, polys, moodTheme }) {
  if (mode === 'BEGIN' && activePolyIdx !== null) {
    return {
      title: 'Drawing Assistant',
      body: 'Click to add the next point, then double-click or press B again to finish this polyline.',
      accent: moodTheme.name,
    };
  }

  if (mode === 'BEGIN') {
    return {
      title: 'Drawing Assistant',
      body: 'Your next click will start a brand new polyline.',
      accent: moodTheme.name,
    };
  }

  if (mode === 'MOVE' && dragTarget) {
    return {
      title: 'Drawing Assistant',
      body: 'A point is selected. Click anywhere on the canvas to move it to that location.',
      accent: 'Move armed',
    };
  }

  if (mode === 'MOVE') {
    return {
      title: 'Drawing Assistant',
      body: 'Move your cursor near a vertex and press M to auto-select the closest point.',
      accent: 'Move mode',
    };
  }

  if (mode === 'DELETE') {
    return {
      title: 'Drawing Assistant',
      body: 'Click near a vertex to remove it from its polyline.',
      accent: 'Delete mode',
    };
  }

  if (polys.length === 0) {
    return {
      title: 'Drawing Assistant',
      body: 'The canvas is empty. Start with BEGIN or use a suggested preset to get going quickly.',
      accent: 'Ready',
    };
  }

  if (mode === 'MOVE_PRESET' && presetTarget) {
    return {
      title: 'Drawing Assistant',
      body: 'A preset is selected. Click a destination to move the whole preset shape there.',
      accent: 'Preset armed',
    };
  }

  if (mode === 'MOVE_PRESET') {
    return {
      title: 'Drawing Assistant',
      body: 'Move your cursor near a preset shape and press P to select it for repositioning.',
      accent: 'Preset mode',
    };
  }

  return {
    title: 'Drawing Assistant',
    body: 'Your scene is ready for another polyline, a point edit, or a preset suggestion.',
    accent: `${polys.length} polylines`,
  };
}

function App() {
  const [polys, setPolys] = useState([]);
  const [mode, setMode] = useState('IDLE');
  const [activePolyIdx, setActivePolyIdx] = useState(null);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const [dragTarget, setDragTarget] = useState(null);
  const [presetTarget, setPresetTarget] = useState(null);
  const [mood, setMood] = useState('😊');
  const [ideasVisible, setIdeasVisible] = useState(true);
  const [assistantVisible, setAssistantVisible] = useState(true);
  const [notice, setNotice] = useState('Press B to begin a new polyline.');
  const [refreshTick, setRefreshTick] = useState(0);
  const canvasRef = useRef(null);
  const refreshTimeoutRef = useRef(null);
  const moodTheme = MOOD_THEMES[mood] ?? MOOD_THEMES['😊'];
  const moodPresets = MOOD_PRESETS[mood] ?? MOOD_PRESETS['😊'];
  const suggestion = getSuggestionCopy(mood, polys.length, moodPresets);
  const assistant = getAssistantState({
    mode,
    activePolyIdx,
    dragTarget,
    presetTarget,
    polys,
    moodTheme,
  });

  const setIdleState = useCallback((message = 'Editor ready.') => {
    setMode('IDLE');
    setActivePolyIdx(null);
    setDragTarget(null);
    setPresetTarget(null);
    setNotice(message);
  }, []);

  const enterBeginMode = useCallback(() => {
    setMode('BEGIN');
    setActivePolyIdx(null);
    setDragTarget(null);
    setPresetTarget(null);
    setNotice('Click on the canvas to create a new polyline.');
  }, []);

  const getClosest = useCallback((x, y) => {
    let minIdx = { pIdx: -1, vIdx: -1 };
    let minDist = HIT_RADIUS;

    polys.forEach((polyline, pIdx) => {
      polyline.points.forEach((vertex, vIdx) => {
        const distance = Math.hypot(vertex.x - x, vertex.y - y);
        if (distance < minDist) {
          minDist = distance;
          minIdx = { pIdx, vIdx };
        }
      });
    });

    return minIdx.pIdx !== -1 ? minIdx : null;
  }, [polys]);

  const enterMoveMode = useCallback(() => {
    const target = getClosest(mousePos.x, mousePos.y);

    setMode('MOVE');
    setActivePolyIdx(null);
    setDragTarget(target);
    setPresetTarget(null);
    setNotice(
      target
        ? 'Point selected. Click a new location on the canvas to move it.'
        : 'Move the cursor near a vertex, then press M to select it.',
    );
  }, [getClosest, mousePos.x, mousePos.y]);

  const enterDeleteMode = useCallback(() => {
    setMode('DELETE');
    setActivePolyIdx(null);
    setDragTarget(null);
    setPresetTarget(null);
    setNotice('Click near a vertex to delete it.');
  }, []);

  const enterMovePresetMode = useCallback(() => {
    let nearestPreset = null;
    let minDist = HIT_RADIUS;

    polys.forEach((polyline, pIdx) => {
      if (polyline.source !== 'preset') {
        return;
      }

      polyline.points.forEach((vertex) => {
        const distance = Math.hypot(vertex.x - mousePos.x, vertex.y - mousePos.y);
        if (distance < minDist) {
          minDist = distance;
          nearestPreset = { pIdx };
        }
      });
    });

    setMode('MOVE_PRESET');
    setActivePolyIdx(null);
    setDragTarget(null);
    setPresetTarget(nearestPreset);
    setNotice(
      nearestPreset
        ? 'Preset selected. Click a new location to move the whole shape.'
        : 'Move the cursor near a preset shape and press P to select it.',
    );
  }, [mousePos.x, mousePos.y, polys]);

  const clearCanvas = useCallback(() => {
    setPolys([]);
    setIdleState('Canvas cleared.');
  }, [setIdleState]);

  const refreshCanvas = useCallback(() => {
    if (refreshTimeoutRef.current) {
      window.clearTimeout(refreshTimeoutRef.current);
    }

    const snapshot = polys.map((polyline) => ({
      ...polyline,
      points: polyline.points.map((vertex) => ({ ...vertex })),
    }));

    setMode('IDLE');
    setActivePolyIdx(null);
    setDragTarget(null);
    setPresetTarget(null);
    setPolys([]);
    setNotice('Refreshing canvas...');

    refreshTimeoutRef.current = window.setTimeout(() => {
      setPolys(snapshot);
      setRefreshTick((value) => value + 1);
      setNotice('Canvas refreshed.');
      refreshTimeoutRef.current = null;
    }, 80);
  }, [polys]);

  const getCanvasPoint = (event) => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    return {
      x: Math.round((event.clientX - rect.left) * scaleX),
      y: Math.round((event.clientY - rect.top) * scaleY),
    };
  };

  const addPreset = (type) => {
    if (polys.length >= MAX_POLYLINES) {
      setNotice(`You can store up to ${MAX_POLYLINES} polylines.`);
      return;
    }

    const presetCount = polys.filter((polyline) => polyline.source === 'preset').length;
    const offsetX = (presetCount % 4) * 48;
    const offsetY = Math.floor(presetCount / 4) * 42;
    const cx = 400 + offsetX;
    const cy = 275 + offsetY;
    let shape = [];

    if (type === 'house') {
      shape = [
        { x: cx - 40, y: cy + 40 },
        { x: cx - 40, y: cy - 20 },
        { x: cx, y: cy - 60 },
        { x: cx + 40, y: cy - 20 },
        { x: cx + 40, y: cy + 40 },
        { x: cx - 40, y: cy + 40 },
      ];
    } else if (type === 'star') {
      shape = [
        { x: cx, y: cy - 50 },
        { x: cx + 15, y: cy - 15 },
        { x: cx + 50, y: cy - 15 },
        { x: cx + 20, y: cy + 10 },
        { x: cx + 30, y: cy + 45 },
        { x: cx, y: cy + 20 },
        { x: cx - 30, y: cy + 45 },
        { x: cx - 20, y: cy + 10 },
        { x: cx - 50, y: cy - 15 },
        { x: cx - 15, y: cy - 15 },
        { x: cx, y: cy - 50 },
      ];
    } else if (type === 'heart') {
      shape = [
        { x: cx, y: cy - 20 },
        { x: cx + 30, y: cy - 50 },
        { x: cx + 60, y: cy - 20 },
        { x: cx, y: cy + 50 },
        { x: cx - 60, y: cy - 20 },
        { x: cx - 30, y: cy - 50 },
        { x: cx, y: cy - 20 },
      ];
    } else if (type === 'raindrop') {
      shape = [
        { x: cx, y: cy - 65 },
        { x: cx + 28, y: cy - 18 },
        { x: cx + 22, y: cy + 30 },
        { x: cx, y: cy + 52 },
        { x: cx - 22, y: cy + 30 },
        { x: cx - 28, y: cy - 18 },
        { x: cx, y: cy - 65 },
      ];
    } else if (type === 'wave') {
      shape = [
        { x: cx - 80, y: cy + 20 },
        { x: cx - 45, y: cy - 12 },
        { x: cx - 10, y: cy + 18 },
        { x: cx + 25, y: cy - 14 },
        { x: cx + 60, y: cy + 20 },
        { x: cx + 90, y: cy - 5 },
      ];
    } else if (type === 'cloud') {
      shape = [
        { x: cx - 65, y: cy + 12 },
        { x: cx - 58, y: cy - 18 },
        { x: cx - 28, y: cy - 32 },
        { x: cx, y: cy - 18 },
        { x: cx + 20, y: cy - 40 },
        { x: cx + 52, y: cy - 25 },
        { x: cx + 65, y: cy + 5 },
        { x: cx + 48, y: cy + 22 },
        { x: cx - 65, y: cy + 12 },
      ];
    } else if (type === 'rectangle') {
      shape = [
        { x: cx - 70, y: cy - 45 },
        { x: cx + 70, y: cy - 45 },
        { x: cx + 70, y: cy + 45 },
        { x: cx - 70, y: cy + 45 },
        { x: cx - 70, y: cy - 45 },
      ];
    } else if (type === 'diamond') {
      shape = [
        { x: cx, y: cy - 65 },
        { x: cx + 58, y: cy },
        { x: cx, y: cy + 65 },
        { x: cx - 58, y: cy },
        { x: cx, y: cy - 65 },
      ];
    } else if (type === 'zigzag') {
      shape = [
        { x: cx - 80, y: cy - 20 },
        { x: cx - 48, y: cy + 26 },
        { x: cx - 16, y: cy - 18 },
        { x: cx + 16, y: cy + 26 },
        { x: cx + 48, y: cy - 18 },
        { x: cx + 80, y: cy + 22 },
      ];
    } else if (type === 'sun') {
      shape = [
        { x: cx, y: cy - 62 },
        { x: cx + 18, y: cy - 18 },
        { x: cx + 62, y: cy - 18 },
        { x: cx + 28, y: cy + 10 },
        { x: cx + 40, y: cy + 54 },
        { x: cx, y: cy + 26 },
        { x: cx - 40, y: cy + 54 },
        { x: cx - 28, y: cy + 10 },
        { x: cx - 62, y: cy - 18 },
        { x: cx - 18, y: cy - 18 },
        { x: cx, y: cy - 62 },
      ];
    } else if (type === 'kite') {
      shape = [
        { x: cx, y: cy - 70 },
        { x: cx + 45, y: cy },
        { x: cx, y: cy + 60 },
        { x: cx - 45, y: cy },
        { x: cx, y: cy - 70 },
        { x: cx + 10, y: cy + 72 },
        { x: cx - 8, y: cy + 98 },
      ];
    } else if (type === 'flower') {
      shape = [
        { x: cx, y: cy - 54 },
        { x: cx + 20, y: cy - 20 },
        { x: cx + 54, y: cy },
        { x: cx + 20, y: cy + 20 },
        { x: cx, y: cy + 54 },
        { x: cx - 20, y: cy + 20 },
        { x: cx - 54, y: cy },
        { x: cx - 20, y: cy - 20 },
        { x: cx, y: cy - 54 },
      ];
    } else if (type === 'burst') {
      shape = [
        { x: cx, y: cy - 70 },
        { x: cx + 18, y: cy - 22 },
        { x: cx + 68, y: cy - 12 },
        { x: cx + 26, y: cy + 12 },
        { x: cx + 44, y: cy + 64 },
        { x: cx, y: cy + 28 },
        { x: cx - 44, y: cy + 64 },
        { x: cx - 26, y: cy + 12 },
        { x: cx - 68, y: cy - 12 },
        { x: cx - 18, y: cy - 22 },
        { x: cx, y: cy - 70 },
      ];
    } else if (type === 'crown') {
      shape = [
        { x: cx - 72, y: cy + 40 },
        { x: cx - 52, y: cy - 24 },
        { x: cx - 16, y: cy + 10 },
        { x: cx, y: cy - 44 },
        { x: cx + 16, y: cy + 10 },
        { x: cx + 52, y: cy - 24 },
        { x: cx + 72, y: cy + 40 },
        { x: cx - 72, y: cy + 40 },
      ];
    } else if (type === 'gem') {
      shape = [
        { x: cx - 32, y: cy - 46 },
        { x: cx + 32, y: cy - 46 },
        { x: cx + 70, y: cy - 4 },
        { x: cx, y: cy + 62 },
        { x: cx - 70, y: cy - 4 },
        { x: cx - 32, y: cy - 46 },
      ];
    }

    setPolys((currentPolys) => [...currentPolys, { points: shape, source: 'preset' }]);
    setActivePolyIdx(null);
    setNotice(`${type} preset added in ${moodTheme.name.toLowerCase()}.`);
  };

  const handleCanvasClick = (event) => {
    const { x, y } = getCanvasPoint(event);

    if (mode === 'BEGIN') {
      if (activePolyIdx === null) {
        if (polys.length >= MAX_POLYLINES) {
          setNotice(`You can store up to ${MAX_POLYLINES} polylines.`);
          return;
        }

        setPolys((currentPolys) => [
          ...currentPolys,
          { points: [{ x, y }], source: 'manual' },
        ]);
        setActivePolyIdx(polys.length);
        setNotice('Point added. Click again to continue this polyline.');
        return;
      }

      setPolys((currentPolys) =>
        currentPolys.map((polyline, pIdx) =>
          pIdx === activePolyIdx
            ? { ...polyline, points: [...polyline.points, { x, y }] }
            : polyline,
        ),
      );
      setNotice('Point added. Double-click or press B to finish this polyline.');
      return;
    }

    if (mode === 'MOVE') {
      if (!dragTarget) {
        const target = getClosest(x, y);
        setDragTarget(target);
        setNotice(
          target
            ? 'Point selected. Click a new location on the canvas to move it.'
            : 'No nearby vertex found to move.',
        );
        return;
      }

      setPolys((currentPolys) =>
        currentPolys.map((polyline, pIdx) =>
          pIdx === dragTarget.pIdx
            ? {
                ...polyline,
                points: polyline.points.map((vertex, vIdx) =>
                  vIdx === dragTarget.vIdx ? { x, y } : vertex,
                ),
              }
            : polyline,
        ),
      );
      setDragTarget(null);
      setNotice('Vertex moved to the new location.');
      return;
    }

    if (mode === 'MOVE_PRESET') {
      if (!presetTarget) {
        let nearestPreset = null;
        let minDist = HIT_RADIUS;

        polys.forEach((polyline, pIdx) => {
          if (polyline.source !== 'preset') {
            return;
          }

          polyline.points.forEach((vertex) => {
            const distance = Math.hypot(vertex.x - x, vertex.y - y);
            if (distance < minDist) {
              minDist = distance;
              nearestPreset = { pIdx };
            }
          });
        });

        setPresetTarget(nearestPreset);
        setNotice(
          nearestPreset
            ? 'Preset selected. Click a new location to move the whole shape.'
            : 'No nearby preset shape found to move.',
        );
        return;
      }

      setPolys((currentPolys) =>
        currentPolys.map((polyline, pIdx) => {
          if (pIdx !== presetTarget.pIdx) {
            return polyline;
          }

          const center = polyline.points.reduce(
            (acc, vertex) => ({
              x: acc.x + vertex.x / polyline.points.length,
              y: acc.y + vertex.y / polyline.points.length,
            }),
            { x: 0, y: 0 },
          );
          const deltaX = x - center.x;
          const deltaY = y - center.y;

          return {
            ...polyline,
            points: polyline.points.map((vertex) => ({
              x: vertex.x + deltaX,
              y: vertex.y + deltaY,
            })),
          };
        }),
      );
      setPresetTarget(null);
      setNotice('Preset moved to the new location.');
      return;
    }

    if (mode === 'DELETE') {
      const target = getClosest(x, y);
      if (!target) {
        setNotice('No nearby vertex found to delete.');
        return;
      }

      setPolys((currentPolys) =>
        currentPolys
          .map((polyline, pIdx) =>
            pIdx === target.pIdx
              ? {
                  ...polyline,
                  points: polyline.points.filter((_, vIdx) => vIdx !== target.vIdx),
                }
              : polyline,
          )
          .filter((polyline) => polyline.points.length > 0),
      );
      setNotice('Vertex deleted.');
    }
  };

  const handleMouseMove = (event) => {
    const point = getCanvasPoint(event);
    setMousePos(point);
  };

  const handleFinish = useCallback(() => {
    if (mode === 'BEGIN' && activePolyIdx !== null) {
      setIdleState('Polyline finished.');
      return;
    }

    if (dragTarget) {
      setDragTarget(null);
      setNotice('Move cancelled.');
      return;
    }

    if (presetTarget) {
      setPresetTarget(null);
      setNotice('Preset move cancelled.');
    }
  }, [activePolyIdx, dragTarget, mode, presetTarget, setIdleState]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const hoveredTarget =
      mode === 'BEGIN' || dragTarget ? null : getClosest(mousePos.x, mousePos.y);

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    polys.forEach((polyline, polylineIdx) => {
      if (polyline.points.length === 0) {
        return;
      }

      ctx.beginPath();
      ctx.strokeStyle = polyline.source === 'preset' ? '#FF8FC0' : moodTheme.line;
      ctx.lineWidth = mood === '🤩' ? 4 : mood === '😄' ? 3.5 : 3;
      ctx.setLineDash(polyline.source === 'preset' ? [10, 8] : []);
      polyline.points.forEach((vertex, vertexIdx) => {
        if (vertexIdx === 0) {
          ctx.moveTo(vertex.x, vertex.y);
        } else {
          ctx.lineTo(vertex.x, vertex.y);
        }
      });
      ctx.stroke();
      ctx.setLineDash([]);

      polyline.points.forEach((vertex, vertexIdx) => {
        const isSelected =
          dragTarget?.pIdx === polylineIdx && dragTarget?.vIdx === vertexIdx;
        const isPresetSelected = presetTarget?.pIdx === polylineIdx;
        const isClosest =
          hoveredTarget?.pIdx === polylineIdx && hoveredTarget?.vIdx === vertexIdx;

        if (isSelected || isPresetSelected) {
          ctx.fillStyle = moodTheme.halo;
          ctx.beginPath();
          ctx.arc(vertex.x, vertex.y, isPresetSelected ? 12 : mood === '🤩' ? 13 : 11, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.fillStyle = isSelected || isPresetSelected ? moodTheme.selectedFill : '#FFFFFF';
        ctx.strokeStyle =
          isSelected || isPresetSelected ? moodTheme.selectedBorder : moodTheme.pointBorder;
        ctx.lineWidth = isSelected || isPresetSelected ? 5 : 2;
        ctx.beginPath();
        ctx.arc(
          vertex.x,
          vertex.y,
          isSelected || isPresetSelected
            ? mood === '🤩'
              ? 9
              : 8
            : isClosest
              ? 7
              : mood === '😞'
                ? 5.5
                : 6,
          0,
          Math.PI * 2,
        );
        ctx.fill();
        ctx.stroke();
      });
    });
  }, [
    dragTarget,
    getClosest,
    mode,
    mood,
    moodTheme,
    mousePos.x,
    mousePos.y,
    polys,
    presetTarget,
    refreshTick,
  ]);

  useEffect(() => {
    const handleKeyDown = (event) => {
      const key = event.key.toLowerCase();

      if (key === 'b') {
        if (mode === 'BEGIN' && activePolyIdx !== null) {
          handleFinish();
        } else {
          enterBeginMode();
        }
      }

      if (key === 'd') {
        enterDeleteMode();
      }

      if (key === 'm') {
        enterMoveMode();
      }

      if (key === 'p') {
        enterMovePresetMode();
      }

      if (key === 'r') {
        refreshCanvas();
      }

      if (key === 'q') {
        clearCanvas();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    activePolyIdx,
    clearCanvas,
    enterBeginMode,
    enterDeleteMode,
    enterMoveMode,
    enterMovePresetMode,
    handleFinish,
    mode,
    refreshCanvas,
  ]);

  useEffect(() => () => {
    if (refreshTimeoutRef.current) {
      window.clearTimeout(refreshTimeoutRef.current);
    }
  }, []);

  return (
    <div className="app-layout">
      <aside className="left-sidebar">
        <div className="brand-card">
          <h1>POLYLINE</h1>
          <p>EDITOR v1.0</p>
        </div>

        <div className="button-stack">
          <button
            className={`btn-begin ${mode === 'BEGIN' ? 'active' : ''}`}
            onClick={enterBeginMode}
          >
            <div className="button-head">
              <span>BEGIN</span>
              <span className="keycap">B</span>
            </div>
            <p>Start a new polyline</p>
          </button>
          <button
            className={`btn-delete ${mode === 'DELETE' ? 'active' : ''}`}
            onClick={enterDeleteMode}
          >
            <div className="button-head">
              <span>DELETE</span>
              <span className="keycap">D</span>
            </div>
            <p>Delete nearest point</p>
          </button>
          <button
            className={`btn-move ${mode === 'MOVE' ? 'active' : ''}`}
            onClick={enterMoveMode}
          >
            <div className="button-head">
              <span>MOVE</span>
              <span className="keycap">M</span>
            </div>
            <p>Move one selected point</p>
          </button>
          <button
            className={`btn-move ${mode === 'MOVE_PRESET' ? 'active' : ''}`}
            onClick={enterMovePresetMode}
          >
            <div className="button-head">
              <span>MOVE PRESET</span>
              <span className="keycap">P</span>
            </div>
            <p>Reposition a preset shape</p>
          </button>
          <button className="btn-refresh" onClick={refreshCanvas}>
            <div className="button-head">
              <span>REFRESH</span>
              <span className="keycap">R</span>
            </div>
            <p>Redraw the current canvas</p>
          </button>
          <button className="btn-quit" onClick={clearCanvas}>
            <div className="button-head">
              <span>QUIT</span>
              <span className="keycap">Q</span>
            </div>
            <p>Exit / Reset canvas</p>
          </button>
        </div>

      </aside>

      <main className="editor-view">
        <div className="canvas-panel">
          <button
            type="button"
            className="ideas-toggle"
            onClick={() => setIdeasVisible((value) => !value)}
          >
            🎀
          </button>
          {assistantVisible ? (
            <div className="assistant-card">
              <div className="assistant-head">
                <span>{assistant.title}</span>
                <div className="assistant-head-actions">
                  <span className="assistant-badge">{assistant.accent}</span>
                  <button
                    type="button"
                    className="assistant-close"
                    onClick={() => setAssistantVisible(false)}
                  >
                    ×
                  </button>
                </div>
              </div>
              <p>{assistant.body}</p>
              <p className="assistant-note">{notice}</p>
              <div className="assistant-actions">
                <button type="button" onClick={enterBeginMode}>
                  Begin
                </button>
                <button type="button" onClick={refreshCanvas}>
                  Refresh
                </button>
                {mode === 'BEGIN' && activePolyIdx !== null ? (
                  <button type="button" onClick={handleFinish}>
                    Finish
                  </button>
                ) : null}
                {mode === 'MOVE' && dragTarget ? (
                  <button type="button" onClick={handleFinish}>
                    Cancel Move
                  </button>
                ) : null}
                {mode === 'MOVE_PRESET' && presetTarget ? (
                  <button type="button" onClick={handleFinish}>
                    Cancel Preset Move
                  </button>
                ) : null}
              </div>
            </div>
          ) : (
            <button
              type="button"
              className="assistant-toggle"
              onClick={() => setAssistantVisible(true)}
            >
              Show Assistant
            </button>
          )}
          <div className="canvas-frame">
            <canvas
              ref={canvasRef}
              className={moodTheme.canvasClass}
              width={800}
              height={550}
              onClick={handleCanvasClick}
              onDoubleClick={handleFinish}
              onMouseMove={handleMouseMove}
            />
            <footer className="info-bar">
              <span>
                <strong>Mode:</strong> {mode}
              </span>
              <span>
                <strong>Position:</strong> {mousePos.x}, {mousePos.y}
              </span>
              <span>
                <strong>Polylines:</strong> {polys.length}
              </span>
              <span>
                <strong>Points:</strong>{' '}
                {polys.reduce((total, polyline) => total + polyline.points.length, 0)}
              </span>
              <button
                type="button"
                className="footer-pill"
                onClick={() => setIdeasVisible((value) => !value)}
              >
                {ideasVisible ? 'Hide Ideas' : 'Show Ideas'}
              </button>
            </footer>
          </div>
        </div>

        {ideasVisible ? (
          <div className="ideas-card">
            <div className="ideas-card-head">
              <h2>BUILD IDEAS</h2>
              <button
                type="button"
                className="ideas-close"
                onClick={() => setIdeasVisible(false)}
              >
                ×
              </button>
            </div>
            <div className="suggestion-card">
              <p className="suggestion-title">{suggestion.title}</p>
              <p className="suggestion-body">{suggestion.body}</p>
              <button
                type="button"
                className="suggestion-action"
                onClick={() => addPreset(suggestion.recommended.key)}
              >
                Add {suggestion.recommended.label}
              </button>
            </div>
            {moodPresets.map((preset) => (
              <button key={preset.key} onClick={() => addPreset(preset.key)}>
                <span className="idea-emoji">{preset.emoji}</span>
                <span>{preset.label}</span>
              </button>
            ))}
          </div>
        ) : null}

        <div className="mood-card">
          <div className="mood-card-head">
            <h2>MOOD BOARD</h2>
          </div>
          <div className="mood-card-body">
            {['😞', '😐', '😊', '😄', '🤩'].map((emoji) => (
              <button
                key={emoji}
                type="button"
                className={`emoji-chip mood-card-chip ${mood === emoji ? 'active' : ''}`}
                onClick={() => {
                  setMood(emoji);
                  setNotice(`${MOOD_THEMES[emoji].name} selected.`);
                }}
              >
                {emoji}
              </button>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}

export default App;
