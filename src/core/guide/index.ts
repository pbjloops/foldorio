import type {
  AssemblyGuidePlan,
  AssemblyGuideStep,
  CompiledScene,
  FlatPiece2D,
  GlueOrderStep,
  PopUpMechanism,
  UnfoldResult,
} from '../types.ts';

function nonEmpty(value: string | undefined): string | undefined {
  if (!value) return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function formatTabList(tabNumbers: readonly number[]): string {
  if (tabNumbers.length === 0) return '';
  if (tabNumbers.length === 1) return String(tabNumbers[0]);
  if (tabNumbers.length === 2) return `${tabNumbers[0]} & ${tabNumbers[1]}`;
  return `${tabNumbers.slice(0, -1).join(', ')} & ${tabNumbers[tabNumbers.length - 1]}`;
}

function buildMechanismCueEn(tabNumbers: readonly number[]): string {
  if (tabNumbers.length === 0) {
    return 'Fold the dashed lines and place on the stage.';
  }
  const noun = tabNumbers.length === 1 ? 'Tab' : 'Tabs';
  return `Fold the dashed lines, then glue ${noun} ${formatTabList(tabNumbers)}.`;
}

function buildMechanismCueDe(tabNumbers: readonly number[]): string {
  if (tabNumbers.length === 0) {
    return 'Falte die gestrichelten Linien und setze das Teil auf die Bühne.';
  }
  const noun = tabNumbers.length === 1 ? 'Lasche' : 'Laschen';
  return `Falte die gestrichelten Linien und klebe ${noun} ${formatTabList(tabNumbers)}.`;
}

function buildStandeesCueEn(tabNumbers: readonly number[]): string {
  if (tabNumbers.length === 0) {
    return 'Fold each character in half, stand them up, and open the stage!';
  }
  const noun = tabNumbers.length === 1 ? 'Tab' : 'Tabs';
  return `Fold each character in half, glue ${noun} ${formatTabList(tabNumbers)}, and open the stage!`;
}

function buildStandeesCueDe(tabNumbers: readonly number[]): string {
  if (tabNumbers.length === 0) {
    return 'Falte jede Figur mittig, stelle sie auf und klappe die Welt auf!';
  }
  const noun = tabNumbers.length === 1 ? 'Lasche' : 'Laschen';
  return `Falte jede Figur mittig, klebe ${noun} ${formatTabList(tabNumbers)} und klappe die Welt auf!`;
}

/**
 * Builds the deterministic, step-by-step interactive 3D assembly guide plan
 * (Bastelanleitung) aligned 1:1 with the printed cut-sheet piece codes,
 * sequential glue tab numbers (1..N), and back-to-front glue-order strip.
 */
export function buildAssemblyGuide(
  compiled: CompiledScene,
  unfold: UnfoldResult,
): AssemblyGuidePlan {
  const mechById = new Map<string, PopUpMechanism>();
  for (const mech of compiled.mechanisms) {
    mechById.set(mech.id, mech);
  }

  let stageBasePiece: FlatPiece2D | undefined;
  const popupPieceByObjectId = new Map<string, FlatPiece2D>();
  const standeePieceByObjectId = new Map<string, FlatPiece2D>();

  for (const piece of unfold.pieces) {
    if (piece.kind === 'stage-base' || piece.objectId === 'stage-base') {
      stageBasePiece ??= piece;
    } else if (piece.kind === 'popup') {
      popupPieceByObjectId.set(piece.objectId, piece);
    } else if (piece.kind === 'standee') {
      standeePieceByObjectId.set(piece.objectId, piece);
    }
  }

  const popupGlueStepByObjectId = new Map<string, GlueOrderStep>();
  let standeeGlueStep: GlueOrderStep | undefined;
  const orderedMechs: PopUpMechanism[] = [];
  const seenMechIds = new Set<string>();

  for (const stripStep of unfold.glueOrderStrip) {
    if (stripStep.kind === 'popup') {
      popupGlueStepByObjectId.set(stripStep.objectId, stripStep);
      const mech = mechById.get(stripStep.objectId);
      if (mech && !seenMechIds.has(mech.id)) {
        seenMechIds.add(mech.id);
        orderedMechs.push(mech);
      }
    } else if (stripStep.kind === 'standee-group') {
      standeeGlueStep ??= stripStep;
    }
  }

  // Deterministic fallback: append any mechanism present in compiled.mechanisms
  // that was not listed in unfold.glueOrderStrip so no piece is ever dropped.
  for (const mech of compiled.mechanisms) {
    if (!seenMechIds.has(mech.id)) {
      seenMechIds.add(mech.id);
      orderedMechs.push(mech);
    }
  }

  const orderedMechIds = orderedMechs.map((m) => m.id);
  const hasStandees = compiled.standees.length > 0;
  const totalSteps = 1 + orderedMechs.length + (hasStandees ? 1 : 0);

  const steps: AssemblyGuideStep[] = [];

  // Step 1: Fold the Stage Base along the center valley spine
  const stageBaseLabel = nonEmpty(stageBasePiece?.pieceCode) ?? 'BASE';
  steps.push({
    stepIndex: 0,
    stepNumber: 1,
    totalSteps,
    kind: 'stage-base',
    pieceLabel: stageBaseLabel,
    titleEn: 'Fold the Stage Base',
    titleDe: 'Bühne in der Mitte falten',
    cueEn: 'Fold along the center valley line so the stage stands upright at 90°.',
    cueDe: 'Falte entlang der mittleren Talfalte, bis die Bühne im 90°-Winkel steht.',
    activeMechanismId: null,
    activeStandeeIds: [],
    tabNumbers: [],
    builtMechanismIds: [],
    upcomingMechanismIds: [...orderedMechIds],
    recommendedAngleDeg: 90,
    demoAngleFromDeg: 180,
    demoAngleToDeg: 90,
  });

  // Steps 2..K: Pop-up mechanisms in exact back-to-front glue-order strip sequence
  for (let i = 0; i < orderedMechs.length; i++) {
    const mech = orderedMechs[i]!;
    const piece = popupPieceByObjectId.get(mech.id);
    const glueStep = popupGlueStepByObjectId.get(mech.id);
    const pieceLabel = nonEmpty(piece?.pieceCode) ?? `P${i + 1}`;
    const tabNumbers = piece
      ? piece.glueTabs.map((t) => t.tabNumber)
      : glueStep
        ? [...glueStep.tabNumbers]
        : [];
    const baseEn = nonEmpty(mech.name) ?? nonEmpty(glueStep?.labelEn) ?? pieceLabel;
    const baseDe = nonEmpty(mech.nameDe) ?? nonEmpty(glueStep?.labelDe) ?? baseEn;
    const titleEn =
      mech.kind === 'parallel-stage' && mech.tierRole === 'lower'
        ? `${baseEn} (Lower)`
        : mech.kind === 'parallel-stage' && mech.tierRole === 'upper'
          ? `${baseEn} (Upper)`
          : baseEn;
    const titleDe =
      mech.kind === 'parallel-stage' && mech.tierRole === 'lower'
        ? `${baseDe} (Unten)`
        : mech.kind === 'parallel-stage' && mech.tierRole === 'upper'
          ? `${baseDe} (Oben)`
          : baseDe;

    steps.push({
      stepIndex: i + 1,
      stepNumber: i + 2,
      totalSteps,
      kind: 'mechanism',
      pieceLabel,
      titleEn,
      titleDe,
      cueEn: buildMechanismCueEn(tabNumbers),
      cueDe: buildMechanismCueDe(tabNumbers),
      activeMechanismId: mech.id,
      activeStandeeIds: [],
      tabNumbers,
      builtMechanismIds: orderedMechIds.slice(0, i),
      upcomingMechanismIds: orderedMechIds.slice(i + 1),
      recommendedAngleDeg: 90,
      demoAngleFromDeg: 0,
      demoAngleToDeg: 90,
    });
  }

  // Final Step (optional): Fold & stand up loose A-frame standee characters
  if (hasStandees) {
    const standeeCodes: string[] = [];
    const standeeTabNumbers: number[] = [];

    for (let i = 0; i < compiled.standees.length; i++) {
      const standee = compiled.standees[i]!;
      const piece = standeePieceByObjectId.get(standee.id);
      standeeCodes.push(nonEmpty(piece?.pieceCode) ?? `C${i + 1}`);
      if (piece) {
        for (const tab of piece.glueTabs) {
          standeeTabNumbers.push(tab.tabNumber);
        }
      }
    }

    const finalStandeeTabs =
      standeeTabNumbers.length > 0
        ? standeeTabNumbers
        : standeeGlueStep
          ? [...standeeGlueStep.tabNumbers]
          : [];
    const pieceLabel =
      standeeCodes.length === 1
        ? standeeCodes[0]!
        : `${standeeCodes[0]}-${standeeCodes[standeeCodes.length - 1]}`;

    steps.push({
      stepIndex: 1 + orderedMechs.length,
      stepNumber: 2 + orderedMechs.length,
      totalSteps,
      kind: 'standees',
      pieceLabel,
      titleEn: 'Fold & Stand Up Characters',
      titleDe: 'Aufstellfiguren falten & aufstellen',
      cueEn: buildStandeesCueEn(finalStandeeTabs),
      cueDe: buildStandeesCueDe(finalStandeeTabs),
      activeMechanismId: null,
      activeStandeeIds: compiled.standees.map((s) => s.id),
      tabNumbers: finalStandeeTabs,
      builtMechanismIds: [...orderedMechIds],
      upcomingMechanismIds: [],
      recommendedAngleDeg: 90,
      demoAngleFromDeg: 0,
      demoAngleToDeg: 90,
    });
  }

  return {
    documentId: nonEmpty(compiled.document.id) ?? unfold.documentId,
    steps,
    totalSteps: steps.length,
    totalTabs: unfold.totalTabs,
  };
}
