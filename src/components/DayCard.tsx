import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { fmtKg } from './ui';
import { cardioDateFor, skipSession, startSession, undoSkip } from '../domain/actions';
import type { DayInfo, SessionStatus } from '../domain/week';
import { brand, fonts, useTheme } from '../theme';

const dayNames = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
const months = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const statusText: Record<SessionStatus, string> = { done: 'Hecho', today: 'Toca hoy', planned: 'Planificado', missed: 'Pasó sin hacer', skipped: 'No realizado' };

function Btn({ label, onPress, strong }: { label: string; onPress: () => void; strong?: boolean }) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => ({ paddingHorizontal: 12, height: 34, borderRadius: 17, justifyContent: 'center', backgroundColor: strong ? brand.aqua : 'transparent', borderWidth: strong ? 0 : 1, borderColor: t.line, opacity: pressed ? 0.7 : 1 })}
    >
      <Text style={{ fontFamily: fonts.bodySemi, fontSize: 13, color: strong ? brand.ink : t.text }}>{label}</Text>
    </Pressable>
  );
}
function Row({ title, sub, color, dashed, children }: { title: string; sub?: string; color: string; dashed?: boolean; children?: React.ReactNode }) {
  const t = useTheme();
  return (
    <View style={{ gap: 8, paddingVertical: 10, borderTopWidth: 1, borderTopColor: t.line }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: dashed ? 'transparent' : color, borderWidth: 1.5, borderColor: color, borderStyle: dashed ? 'dashed' : 'solid' }} />
        <View style={{ flex: 1 }}>
          <Text style={{ fontFamily: fonts.bodyBold, fontSize: 16, color: t.text }}>{title}</Text>
          {sub ? <Text style={{ fontFamily: fonts.body, fontSize: 12, color: t.muted }}>{sub}</Text> : null}
        </View>
      </View>
      {children ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, paddingLeft: 20 }}>{children}</View> : null}
    </View>
  );
}

// Tarjeta de un día: lo que toca, lo que se hizo, y acciones para empezar, registrar o editar.
export function DayCard({ day, todayIdx, onClose }: { day: DayInfo | null; todayIdx: number; onClose: () => void }) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  if (!day) return null;
  const past = day.idx < todayIdx;
  const isToday = day.idx === todayIdx;
  const future = day.idx > todayIdx;
  const d = new Date(day.date);
  const go = (fn: () => void) => {
    onClose();
    fn();
  };

  const empty = !day.planned.length && !day.extra.length && !day.cardio.length;

  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <Pressable accessibilityLabel="Cerrar" onPress={onClose} style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)' }} />
      <View style={{ maxHeight: '80%', backgroundColor: t.surface, borderTopLeftRadius: 22, borderTopRightRadius: 22, padding: 20, paddingBottom: 20 + insets.bottom, gap: 6 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <View>
            <Text style={{ fontFamily: fonts.display, fontSize: 24, color: t.text }}>{dayNames[day.idx]} {d.getDate()}</Text>
            <Text style={{ fontFamily: fonts.body, fontSize: 13, color: isToday ? brand.orange : t.muted }}>{isToday ? 'Hoy' : `${d.getDate()} de ${months[d.getMonth()]}`}</Text>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel="Cerrar" onPress={onClose} hitSlop={10} style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: t.line, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ fontSize: 16, color: t.text }}>×</Text>
          </Pressable>
        </View>
        <ScrollView contentContainerStyle={{ paddingBottom: 4 }}>
          {empty ? <Text style={{ fontFamily: fonts.body, fontSize: 14, color: t.muted, paddingVertical: 10 }}>Día de descanso.</Text> : null}
          {day.planned.map(({ ps, status, log, skipLog }) => (
            <Row key={ps.id} title={ps.name} sub={`${statusText[status]} · ${ps.exercises.length} ejercicios`} color={status === 'done' ? brand.aqua : status === 'planned' ? brand.aqua : brand.orange} dashed={status !== 'done'}>
              {status === 'done' && log ? <Btn label="Ver resumen" onPress={() => go(() => router.push(`/resumen/${log.id}`))} /> : null}
              {status === 'today' ? <Btn strong label="Empezar" onPress={() => go(() => startSession(ps.id))} /> : null}
              {status === 'missed' ? <Btn strong label="Registrar" onPress={() => go(() => startSession(ps.id, day.date))} /> : null}
              {status !== 'done' && status !== 'skipped' && !future ? <Btn label="No realizado" onPress={() => skipSession(ps, day.date)} /> : null}
              {status === 'skipped' && skipLog ? <Btn label="Deshacer no realizado" onPress={() => undoSkip(skipLog.id)} /> : null}
              {status !== 'done' ? <Btn label="Editar ejercicios" onPress={() => go(() => router.push(`/editar-sesion/${ps.id}`))} /> : null}
            </Row>
          ))}
          {day.extra.map((l) => (
            <Row key={l.id} title={l.name} sub="Hecho" color={brand.aqua}>
              <Btn label="Ver resumen" onPress={() => go(() => router.push(`/resumen/${l.id}`))} />
            </Row>
          ))}
          {day.cardio.map((c, k) => {
            const type = c.log?.type ?? c.plan!.type;
            const sub = c.log
              ? ['Hecho', `${c.log.minutes} min`, c.log.km ? `${fmtKg(c.log.km)} km` : null, c.log.kcal ? `${c.log.kcal} kcal` : null].filter(Boolean).join(' · ')
              : `${c.status === 'missed' ? 'Pasó sin hacer' : 'Planificado'} · ${c.plan!.minutes} min`;
            return (
              <Row key={c.log?.id ?? c.plan?.id ?? k} title={type} sub={sub} color={brand.orange} dashed={!c.log}>
                {c.log ? <Btn label="Ver o editar" onPress={() => go(() => router.push({ pathname: '/cardio/registro', params: { id: c.log!.id } }))} /> : null}
                {!c.log && isToday ? <Btn strong label="Empezar" onPress={() => go(() => router.push({ pathname: '/cardio/hacer', params: { type, plannedId: c.plan!.id, minutes: String(c.plan!.minutes) } }))} /> : null}
                {!c.log && !future ? (
                  <Btn label="Anotar" onPress={() => go(() => router.push({ pathname: '/cardio/registro', params: { type, plannedId: c.plan!.id, minutes: String(c.plan!.minutes), date: cardioDateFor(day.date) ?? '' } }))} />
                ) : null}
              </Row>
            );
          })}
        </ScrollView>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingTop: 8, borderTopWidth: 1, borderTopColor: t.line }}>
          {future ? (
            <Btn label="Editar en Rutina" onPress={() => go(() => router.push('/rutina'))} />
          ) : (
            <>
              <Btn label={past ? '+ Registrar entrenamiento' : '+ Entrenamiento'} onPress={() => go(() => startSession(null, day.date))} />
              <Btn label="+ Anotar cardio" onPress={() => go(() => router.push({ pathname: '/cardio/registro', params: { date: cardioDateFor(day.date) ?? '' } }))} />
            </>
          )}
        </View>
      </View>
    </Modal>
  );
}
