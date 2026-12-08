/**
 * Foldorio Bilingual i18n Contract (EN + DE)
 * Frozen by Coordinator before spawning catalog-i18n-audio and studio-ui workers.
 */

import type { LocaleId } from '../core/types.ts';

export type I18nLocale = LocaleId;

export interface I18nDictionary {
  // Brand & Top Bar
  readonly appName: string;
  readonly appTagline: string;
  readonly tabBuildWorld: string;
  readonly tabPrintSheet: string;
  readonly btnWorlds: string;
  readonly btnUndo: string;
  readonly btnRedo: string;
  readonly btnSoundOn: string;
  readonly btnSoundOff: string;
  readonly btnCraftPro: string;
  readonly btnSaveFile: string;
  readonly btnOpenFile: string;

  // Print Budget Pill & Breakdown
  readonly budgetSheetSingular: string;
  readonly budgetSheetPlural: string;
  readonly budgetMinutesShort: string;
  readonly budgetScissorsSafe: string;
  readonly budgetTrickyCuts: string;
  readonly budgetMakerOnly: string;
  readonly budgetPopoverTitle: string;
  readonly budgetCutPiecesLabel: string;
  readonly budgetGlueTabsLabel: string;
  readonly budgetColoringExtra: string;
  readonly budgetAutoTidy: string;
  readonly budgetToastTwoSheets: string;
  readonly budgetToastTrickyCuts: string;

  // Story Palette Tabs & Worlds
  readonly paletteTabWorlds: string;
  readonly paletteTabBuildings: string;
  readonly paletteTabCharacters: string;
  readonly paletteTabDecor: string;
  readonly worldStorybookCastle: string;
  readonly worldWoodlandCamp: string;
  readonly worldOceanIsland: string;
  readonly worldBlankStage: string;
  readonly stageSizeLabel: string;
  readonly stageSizeOneSheet: string;
  readonly stageSizeTwoSheet: string;
  readonly tapToPlaceHint: string;
  readonly cancelPlacement: string;

  // Fold Bar & Camera Chips
  readonly foldSliderLabel: string;
  readonly foldClosed: string;
  readonly foldStage: string;
  readonly foldOpen: string;
  readonly foldTestAction: string;
  readonly foldNudgeHint: string;
  readonly cameraPlayView: string;
  readonly cameraTopView: string;
  readonly cameraSideView: string;

  // Selection Pill & Kid-Friendly Warnings
  readonly actionScaleSmall: string;
  readonly actionScaleMedium: string;
  readonly actionScaleLarge: string;
  readonly actionFlip: string;
  readonly actionDuplicate: string;
  readonly actionDelete: string;
  readonly warningNeedsRoom: string;
  readonly warningAutoTidy: string;
  readonly warningNoValidSpot: string;

  // Scene Caption / Book-Report Plaque
  readonly captionSectionTitle: string;
  readonly captionTitleLabel: string;
  readonly captionTitlePlaceholder: string;
  readonly captionAuthorLabel: string;
  readonly captionAuthorPlaceholder: string;
  readonly captionPlacementLabel: string;
  readonly captionPlacementFront: string;
  readonly captionPlacementBackdrop: string;
  readonly captionStyleLabel: string;
  readonly captionStyleRibbon: string;
  readonly captionStyleMinimal: string;

  // Print Sheet Tab
  readonly printStyleHeading: string;
  readonly printModeColorTitle: string;
  readonly printModeColorDesc: string;
  readonly printModeColoringTitle: string;
  readonly printModeColoringDesc: string;
  readonly printPaperSizeLabel: string;
  readonly printPaperWeightLabel: string;
  readonly printPaper160Label: string;
  readonly printPaper250Label: string;
  readonly printToolsHeading: string;
  readonly printToolScissors: string;
  readonly printToolGlueStick: string;
  readonly printToolRulerScore: string;
  readonly printToolMarkers: string;
  readonly printDownloadPdf: string;
  readonly printNow: string;
  readonly printSheetOf: string;
  readonly printActualSizeNote: string;

  // Craft Pro Drawer (Collapsed by Default)
  readonly craftProTitle: string;
  readonly craftProSubtitle: string;
  readonly craftProGeometryHeading: string;
  readonly craftProOverlaysHeading: string;
  readonly craftProOverlayTabs: string;
  readonly craftProOverlayFolds: string;
  readonly craftProOverlayClearance: string;
  readonly craftProOverlayGrid: string;
  readonly craftProOverlayBackOrbit: string;
  readonly craftProExportHeading: string;
  readonly craftProDownloadCricutSvg: string;
  readonly craftProDownloadCricutZip: string;
  readonly craftProFoldGuidesLabel: string;
  readonly craftProFoldGuidesOnPiece: string;
  readonly craftProFoldGuidesMarginTicks: string;
  readonly craftProCopierMarginLabel: string;
  readonly craftProSnapSafeAction: string;
  readonly craftProTabPlacementLabel: string;
  readonly craftProTabInward: string;
  readonly craftProTabOutward: string;
  readonly craftProNoSelection: string;
  readonly craftProMountainFold: string;
  readonly craftProValleyFold: string;
  readonly craftProGlueTab: string;

  // Errors & File IO
  readonly fileImportError: string;
  readonly fileSavedNotice: string;
  readonly confirmBlankStage: string;
}

export type I18nKey = keyof I18nDictionary;
