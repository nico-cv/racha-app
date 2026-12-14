import { useEffect, useRef, useState } from 'react';
import { Pressable, Text, Vibration, View } from 'react-native';
import { useAudioPlayer } from 'expo-audio';
import { fmtClock } from './ui';
import { brand, fonts, useTheme } from '../theme';

// Herramientas para hacer cardio: cronómetro, temporizador e intervalos con aviso sonoro.
// Cada una informa los segundos que lleva, para registrarlos al terminar.

export type TimerMode = 'cronometro' | 'temporizador' | 'intervalos';

type Clock = { running: boolean; startedAt: number; base: number }; // base = ms acumulados antes de la última partida
const idle: Clock = { running: false, startedAt: 0, base: 0 };
const elapsedMs = (c: Clock, now: number) => c.base + (c.running ? now - c.startedAt : 0);

function useTicker(on: boolean) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!on) return;
    const h = setInterval(() => setNow(Date.now()), 200);
    return () => clearInterval(h);
  }, [on]);
  return now;
}

function useSounds() {
  const beep = useAudioPlayer(require('../../assets/sounds/beep.wav'));
  const alarm = useAudioPlayer(require('../../assets/sounds/alarm.wav'));
  const play = (p: typeof beep) => {
    try {
      p.seekTo(0);
      p.play();
    } catch {
      // sin audio disponible: queda la vibración
    }
  };
  return {
    beep: () => {
      play(beep);
      Vibration.vibrate(150);
    },
    alarm: () => {
      play(alarm);
      Vibration.vibrate([0, 400, 200, 400, 200, 600]);
    },
  };
}

export function CardioTimers({ mode, onElapsed }: { mode: TimerMode; onElapsed: (sec: number) => void }) {
  if (mode === 'cronometro') return <Stopwatch onElapsed={onElapsed} />;
  if (mode === 'temporizador') return <Countdown onElapsed={onElapsed} />;
  return <Intervals onElapsed={onElapsed} />;
}

function Controls({ running, started, onStart, onPause, onReset, extra }: { running: boolean; started: boolean; onStart: () => void; onPause: () => void; onReset: () => void; extra?: { label: string; onPress: () => void } }) {
  const t = useTheme();
  const round = { height: 52, borderRadius: 26, alignItems: 'center' as const, justifyContent: 'center' as const, paddingHorizontal: 22 };
  return (
    <View style={{ flexDirection: 'row', gap: 10, justifyContent: 'center' }}>
      <Pressable accessibilityRole="button" onPress={onReset} disabled={!started} style={[round, { borderWidth: 1, borderColor: t.line, opacity: started ? 1 : 0.4 }]}>
        <Text style={{ fontFamily: fonts.bodySemi, fontSize: 15, color: t.text }}>Reiniciar</Text>
      </Pressable>
      {extra && running ? (
        <Pressable accessibilityRole="button" onPress={extra.onPress} style={[round, { borderWidth: 1, borderColor: t.line }]}>
          <Text style={{ fontFamily: fonts.bodySemi, fontSize: 15, color: t.text }}>{extra.label}</Text>
        </Pressable>
      ) : null}
      <Pressable accessibilityRole="button" onPress={running ? onPause : onStart} style={[round, { minWidth: 120, backgroundColor: running ? 'transparent' : brand.orange, borderWidth: running ? 2 : 0, borderColor: brand.orange }]}>
        <Text style={{ fontFamily: fonts.bodyBold, fontSize: 16, color: running ? t.text : brand.ink }}>{running ? 'Pausa' : started ? 'Seguir' : 'Empezar'}</Text>
      </Pressable>
    </View>
  );
}

function Big({ value, sub, color }: { value: string; sub?: string; color?: string }) {
  const t = useTheme();
  return (
    <View style={{ alignItems: 'center', paddingVertical: 8 }}>
      <Text accessibilityRole="timer" style={{ fontFamily: fonts.display, fontSize: 64, color: color ?? t.text, fontVariant: ['tabular-nums'] }}>{value}</Text>
      {sub ? <Text style={{ fontFamily: fonts.bodySemi, fontSize: 14, color: t.muted }}>{sub}</Text> : null}
    </View>
  );
}

function Stopwatch({ onElapsed }: { onElapsed: (sec: number) => void }) {
  const t = useTheme();
  const [c, setC] = useState<Clock>(idle);
  const [laps, setLaps] = useState<number[]>([]);
  const now = useTicker(c.running);
  const ms = elapsedMs(c, now);
  const sec = Math.floor(ms / 1000);
  useEffect(() => onElapsed(sec), [sec, onElapsed]);
  const lapStart = laps.reduce((a, b) => a + b, 0);
  return (
    <View style={{ gap: 12 }}>
      <Big value={fmtClock(sec)} sub={laps.length ? `Vuelta ${laps.length + 1} · ${fmtClock(Math.floor((ms - lapStart) / 1000))}` : 'Cronómetro'} />
      <Controls
        running={c.running}
        started={ms > 0}
        onStart={() => setC((x) => ({ ...x, running: true, startedAt: Date.now() }))}
        onPause={() => setC((x) => ({ running: false, startedAt: 0, base: elapsedMs(x, Date.now()) }))}
        onReset={() => {
          setC(idle);
          setLaps([]);
        }}
        extra={{ label: 'Vuelta', onPress: () => setLaps((l) => [...l, elapsedMs(c, Date.now()) - l.reduce((a, b) => a + b, 0)]) }}
      />
      {laps.map((l, i) => (
        <View key={i} style={{ flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 8 }}>
          <Text style={{ fontFamily: fonts.body, fontSize: 14, color: t.muted }}>Vuelta {i + 1}</Text>
          <Text style={{ fontFamily: fonts.displayBold, fontSize: 15, color: t.text }}>{fmtClock(Math.floor(l / 1000))}</Text>
        </View>
      )).reverse()}
    </View>
  );
}

function SmallStep({ label, value, onDown, onUp }: { label: string; value: string; onDown: () => void; onUp: () => void }) {
  const t = useTheme();
  const btn = { width: 40, height: 40, borderRadius: 20, borderWidth: 1, borderColor: t.line, alignItems: 'center' as const, justifyContent: 'center' as const };
  return (
    <View style={{ flex: 1, alignItems: 'center', gap: 4 }}>
      <Text style={{ fontFamily: fonts.body, fontSize: 12, color: t.muted }}>{label}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <Pressable accessibilityRole="button" accessibilityLabel={`Menos ${label}`} onPress={onDown} style={btn}>
          <Text style={{ fontSize: 18, color: t.text }}>−</Text>
        </Pressable>
        <Text style={{ minWidth: 52, textAlign: 'center', fontFamily: fonts.displayBold, fontSize: 18, color: t.text }}>{value}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel={`Más ${label}`} onPress={onUp} style={btn}>
          <Text style={{ fontSize: 18, color: t.text }}>+</Text>
        </Pressable>
      </View>
    </View>
  );
}

function Countdown({ onElapsed }: { onElapsed: (sec: number) => void }) {
  const t = useTheme();
  const sounds = useSounds();
  const [total, setTotal] = useState(20 * 60);
  const [c, setC] = useState<Clock>(idle);
  const now = useTicker(c.running);
  const done = Math.min(total, Math.floor(elapsedMs(c, now) / 1000));
  const left = total - done;
  const rang = useRef(false);
  useEffect(() => onElapsed(done), [done, onElapsed]);
  useEffect(() => {
    if (c.running && left <= 0 && !rang.current) {
      rang.current = true;
      sounds.alarm();
      setC((x) => ({ running: false, startedAt: 0, base: elapsedMs(x, Date.now()) }));
    }
  }, [c.running, left, sounds]);
  const started = done > 0;
  return (
    <View style={{ gap: 12 }}>
      <Big value={fmtClock(left)} sub={left <= 0 ? '¡Tiempo!' : 'Temporizador'} color={left <= 0 ? brand.orange : undefined} />
      {!started ? (
        <>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, justifyContent: 'center' }}>
            {[5, 10, 20, 30, 45, 60].map((m) => (
              <Pressable key={m} accessibilityRole="button" onPress={() => setTotal(m * 60)} style={{ paddingHorizontal: 12, height: 34, borderRadius: 17, justifyContent: 'center', borderWidth: 1, borderColor: total === m * 60 ? brand.aqua : t.line, backgroundColor: total === m * 60 ? brand.aqua : 'transparent' }}>
                <Text style={{ fontFamily: fonts.bodySemi, fontSize: 13, color: total === m * 60 ? brand.ink : t.text }}>{m} min</Text>
              </Pressable>
            ))}
          </View>
          <View style={{ flexDirection: 'row' }}>
            <SmallStep label="Minutos" value={String(Math.floor(total / 60))} onDown={() => setTotal((x) => Math.max(15, x - 60))} onUp={() => setTotal((x) => x + 60)} />
            <SmallStep label="Segundos" value={String(total % 60).padStart(2, '0')} onDown={() => setTotal((x) => Math.max(15, x - 15))} onUp={() => setTotal((x) => x + 15)} />
          </View>
        </>
      ) : null}
      <Controls
        running={c.running}
        started={started}
        onStart={() => {
          if (left <= 0) return;
          setC((x) => ({ ...x, running: true, startedAt: Date.now() }));
        }}
        onPause={() => setC((x) => ({ running: false, startedAt: 0, base: elapsedMs(x, Date.now()) }))}
        onReset={() => {
          rang.current = false;
          setC(idle);
        }}
      />
      <Text style={{ fontFamily: fonts.body, fontSize: 12, color: t.muted, textAlign: 'center' }}>Suena una alarma y vibra al terminar.</Text>
    </View>
  );
}

type Phase = { kind: 'warm' | 'work' | 'rest' | 'cool'; sec: number; round: number };

function buildPhases(warm: number, work: number, rest: number, rounds: number, cool: number): Phase[] {
  const out: Phase[] = [];
  if (warm) out.push({ kind: 'warm', sec: warm, round: 0 });
  for (let r = 1; r <= rounds; r++) {
    out.push({ kind: 'work', sec: work, round: r });
    if (rest && r < rounds) out.push({ kind: 'rest', sec: rest, round: r });
  }
  if (cool) out.push({ kind: 'cool', sec: cool, round: rounds });
  return out;
}

const phaseName = { warm: 'Calentamiento', work: 'Trabajo', rest: 'Descanso', cool: 'Vuelta a la calma' };

const presets = [
  { label: 'Tabata 20/10 × 8', warm: 0, work: 20, rest: 10, rounds: 8, cool: 0 },
  { label: 'HIIT 40/20 × 10', warm: 300, work: 40, rest: 20, rounds: 10, cool: 180 },
  { label: 'Trote 1 / caminata 2 × 8', warm: 300, work: 60, rest: 120, rounds: 8, cool: 300 },
];

function Intervals({ onElapsed }: { onElapsed: (sec: number) => void }) {
  const t = useTheme();
  const sounds = useSounds();
  const [cfg, setCfg] = useState({ warm: 300, work: 40, rest: 20, rounds: 10, cool: 180 });
  const [c, setC] = useState<Clock>(idle);
  const phases = buildPhases(cfg.warm, cfg.work, cfg.rest, cfg.rounds, cfg.cool);
  const totalSec = phases.reduce((n, p) => n + p.sec, 0);
  const now = useTicker(c.running);
  const sec = Math.min(totalSec, Math.floor(elapsedMs(c, now) / 1000));
  let acc = 0;
  let idx = phases.length - 1;
  for (let i = 0; i < phases.length; i++) {
    if (sec < acc + phases[i].sec) {
      idx = i;
      break;
    }
    acc += phases[i].sec;
  }
  const finished = sec >= totalSec && totalSec > 0;
  const cur = phases[idx];
  const left = finished ? 0 : acc + (cur?.sec ?? 0) - sec;
  const lastIdx = useRef(-1);
  useEffect(() => onElapsed(sec), [sec, onElapsed]);
  useEffect(() => {
    if (!c.running) return;
    if (finished) {
      if (lastIdx.current !== -2) sounds.alarm();
      lastIdx.current = -2;
      return;
    }
    if (lastIdx.current !== idx) {
      if (lastIdx.current >= 0) sounds.beep();
      lastIdx.current = idx;
    }
  }, [c.running, idx, finished, sounds]);
  const started = sec > 0;
  const color = cur?.kind === 'work' ? brand.orange : cur?.kind === 'rest' ? brand.aqua : t.text;
  const set = (k: keyof typeof cfg, d: number, min: number) => setCfg((x) => ({ ...x, [k]: Math.max(min, x[k] + d) }));
  const fmtS = (s: number) => (s >= 60 ? fmtClock(s) : `${s} s`);
  return (
    <View style={{ gap: 12 }}>
      {started || finished ? (
        <View style={{ alignItems: 'center', gap: 4 }}>
          <Text style={{ fontFamily: fonts.display, fontSize: 18, letterSpacing: 1, color }}>{finished ? '¡Terminado!' : phaseName[cur.kind].toUpperCase()}</Text>
          <Big value={fmtClock(left)} sub={finished ? `${fmtClock(totalSec)} en total` : `Ronda ${Math.max(1, cur.round)} de ${cfg.rounds} · quedan ${fmtClock(totalSec - sec)}`} color={color} />
          <View style={{ flexDirection: 'row', gap: 2, width: '100%' }}>
            {phases.map((p, i) => (
              <View key={i} style={{ flex: p.sec, height: 6, borderRadius: 2, backgroundColor: p.kind === 'work' ? brand.orange : p.kind === 'rest' ? brand.aqua : t.pending, opacity: i < idx || finished ? 0.35 : 1 }} />
            ))}
          </View>
        </View>
      ) : (
        <>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {presets.map((p) => (
              <Pressable key={p.label} accessibilityRole="button" onPress={() => setCfg({ warm: p.warm, work: p.work, rest: p.rest, rounds: p.rounds, cool: p.cool })} style={{ paddingHorizontal: 12, height: 34, borderRadius: 17, justifyContent: 'center', borderWidth: 1, borderColor: t.line }}>
                <Text style={{ fontFamily: fonts.bodySemi, fontSize: 13, color: t.text }}>{p.label}</Text>
              </Pressable>
            ))}
          </View>
          <View style={{ flexDirection: 'row' }}>
            <SmallStep label="Trabajo" value={fmtS(cfg.work)} onDown={() => set('work', -5, 5)} onUp={() => set('work', 5, 5)} />
            <SmallStep label="Descanso" value={fmtS(cfg.rest)} onDown={() => set('rest', -5, 0)} onUp={() => set('rest', 5, 0)} />
          </View>
          <View style={{ flexDirection: 'row' }}>
            <SmallStep label="Rondas" value={String(cfg.rounds)} onDown={() => set('rounds', -1, 1)} onUp={() => set('rounds', 1, 1)} />
            <SmallStep label="Calentar" value={fmtS(cfg.warm)} onDown={() => set('warm', -60, 0)} onUp={() => set('warm', 60, 0)} />
          </View>
          <View style={{ flexDirection: 'row' }}>
            <SmallStep label="Vuelta a la calma" value={fmtS(cfg.cool)} onDown={() => set('cool', -60, 0)} onUp={() => set('cool', 60, 0)} />
            <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ fontFamily: fonts.body, fontSize: 12, color: t.muted }}>Total</Text>
              <Text style={{ fontFamily: fonts.displayBold, fontSize: 18, color: t.text }}>{fmtClock(totalSec)}</Text>
            </View>
          </View>
        </>
      )}
      <Controls
        running={c.running && !finished}
        started={started}
        onStart={() => {
          if (finished) return;
          setC((x) => ({ ...x, running: true, startedAt: Date.now() }));
        }}
        onPause={() => setC((x) => ({ running: false, startedAt: 0, base: elapsedMs(x, Date.now()) }))}
        onReset={() => {
          lastIdx.current = -1;
          setC(idle);
        }}
      />
      <Text style={{ fontFamily: fonts.body, fontSize: 12, color: t.muted, textAlign: 'center' }}>Suena un pitido en cada cambio y una alarma al terminar.</Text>
    </View>
  );
}

const modeTabs: { key: TimerMode; label: string }[] = [
  { key: 'cronometro', label: 'Cronómetro' },
  { key: 'temporizador', label: 'Temporizador' },
  { key: 'intervalos', label: 'Intervalos' },
];

// Selector de herramienta + la herramienta. Cambiar de herramienta reinicia el reloj.
export function TimerPanel({ onElapsed, initial = 'cronometro' }: { onElapsed: (sec: number) => void; initial?: TimerMode }) {
  const t = useTheme();
  const [mode, setMode] = useState<TimerMode>(initial);
  return (
    <View style={{ gap: 18 }}>
      <View style={{ flexDirection: 'row', borderRadius: 14, borderWidth: 1, borderColor: t.line, overflow: 'hidden' }}>
        {modeTabs.map((m) => (
          <Pressable
            key={m.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: mode === m.key }}
            onPress={() => setMode(m.key)}
            style={{ flex: 1, height: 40, alignItems: 'center', justifyContent: 'center', backgroundColor: mode === m.key ? t.current : 'transparent' }}
          >
            <Text style={{ fontFamily: fonts.bodySemi, fontSize: 13, color: mode === m.key ? t.text : t.muted }}>{m.label}</Text>
          </Pressable>
        ))}
      </View>
      <CardioTimers key={mode} mode={mode} onElapsed={onElapsed} />
    </View>
  );
}
