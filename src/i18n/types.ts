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
  readonly tabBuildShort: string;
  readonly tabPrintSheet: string;
  readonly tabPrintShort: string;
  readonly btnWorlds: string;
  readonly btnMoreTools: string;
  readonly paletteHide: string;
  readonly paletteShow: string;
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
  readonly worldSpaceStation: string;
  readonly worldDinoValley: string;
  readonly worldCoralReef: string;
  readonly worldWinterVillage: string;
  readonly worldArcticCove: string;
  readonly worldSpringGarden: string;
  readonly worldAutumnMeadow: string;
  readonly worldBlankStage: string;
  readonly worldFilterAll: string;
  readonly stageSizeLabel: string;
  readonly stageSizeOneSheet: string;
  readonly stageSizeTwoSheet: string;
  readonly tapToPlaceHint: string;
  readonly cancelPlacement: string;
  readonly replaceObjectChip: string;
  readonly replaceMultipleChip: string;
  readonly replacedObjectToast: string;
  readonly replacedMultipleToast: string;
  readonly spotCannotFitChip: string;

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
  readonly captionAddPlateTitle: string;
  readonly captionAddPlateHint: string;
  readonly captionPlatePlacedHint: string;
  readonly captionPlateSizeLabel: string;
  readonly captionFontSizeLabel: string;
  readonly captionFontSmaller: string;
  readonly captionFontLarger: string;
  readonly captionColorLabel: string;
  readonly swatchDefaultReset: string;
  readonly standeeBackdropLabel: string;
  readonly standeeBackdropCustom: string;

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

  // Wave 2 — Draw-Your-Own Cutout Pad
  readonly btnDrawCutout: string;
  readonly drawModalTitle: string;
  readonly drawModalSubtitle: string;
  readonly drawNameLabel: string;
  readonly drawNamePlaceholder: string;
  readonly drawTargetLabel: string;
  readonly drawTargetStandee: string;
  readonly drawTargetPopup: string;
  readonly drawToolPen: string;
  readonly drawToolEraser: string;
  readonly drawBrushSmall: string;
  readonly drawBrushMedium: string;
  readonly drawBrushLarge: string;
  readonly drawUndoStroke: string;
  readonly drawClearCanvas: string;
  readonly drawPreviewColor: string;
  readonly drawPreviewBw: string;
  readonly drawSmoothBadgeSafe: string;
  readonly drawEmptyHint: string;
  readonly drawCreateAndPlace: string;
  readonly drawCancel: string;

  // Wave 2 — Photo / Image Cutout Importer (100% Local)
  readonly btnUploadCutout: string;
  readonly photoModalTitle: string;
  readonly photoModalSubtitle: string;
  readonly photoChooseFile: string;
  readonly photoDropHint: string;
  readonly photoFrameModeLabel: string;
  readonly photoFrameAutoTrim: string;
  readonly photoFrameOval: string;
  readonly photoFrameArch: string;
  readonly photoThresholdLabel: string;
  readonly photoBwContrastLabel: string;
  readonly photoPrivacyBadge: string;
  readonly photoErrorInvalid: string;

  // Wave 2 — Custom Cutouts Shelf
  readonly customSectionTitle: string;
  readonly customEmptyHint: string;
  readonly customDeleteAsset: string;

  // Wave 2 — Surface Texture Stamps (0 Cuts)
  readonly stampsSectionTitle: string;
  readonly stampsSectionHint: string;
  readonly stampsFilterAll: string;
  readonly stampsFilterFloor: string;
  readonly stampsFilterBackdrop: string;

  // Wave 2 — Classroom Pack Batch PDF (Teachers)
  readonly batchSectionTitle: string;
  readonly batchSectionDesc: string;
  readonly batchOpenModal: string;
  readonly batchModalTitle: string;
  readonly batchModeCopies: string;
  readonly batchModeBundle: string;
  readonly batchCopiesLabel: string;
  readonly batchClassNameLabel: string;
  readonly batchClassNamePlaceholder: string;
  readonly batchTeacherNameLabel: string;
  readonly batchTeacherNamePlaceholder: string;
  readonly batchAddFilesBtn: string;
  readonly batchIncludeSummaryLabel: string;
  readonly batchSummaryStats: string;
  readonly batchRemoveEntry: string;
  readonly batchDownloadPdf: string;
  readonly batchEmptyError: string;
  readonly batchImportError: string;

  // Wave 2 — Offline PWA
  readonly pwaOfflineReady: string;
  readonly pwaInstallApp: string;

  // Wave 3 — Multi-Spread Pop-Up Books
  readonly bookTurnIntoBook: string;
  readonly bookExitToSingle: string;
  readonly bookModeBadge: string;
  readonly bookSpreadLabel: string;
  readonly bookSpreadOf: string;
  readonly bookAddSpread: string;
  readonly bookDuplicateSpread: string;
  readonly bookDeleteSpread: string;
  readonly bookMoveSpreadLeft: string;
  readonly bookMoveSpreadRight: string;
  readonly bookMaxSpreadsHint: string;
  readonly bookCoverCardTitle: string;
  readonly bookTitleLabel: string;
  readonly bookTitlePlaceholder: string;
  readonly bookAuthorLabel: string;
  readonly bookAuthorPlaceholder: string;
  readonly bookCoverColorLabel: string;
  readonly bookSaveFile: string;
  readonly bookOpenFile: string;
  readonly bookSavedNotice: string;
  readonly bookImportError: string;
  readonly bookPrintHeading: string;
  readonly bookPrintDesc: string;
  readonly bookIncludeCoverSheet: string;
  readonly bookDownloadPdf: string;
  readonly bookSheetSummary: string;

  // Wave 3 — Zero-Server URL-Hash & Offline QR Share
  readonly btnShareWorld: string;
  readonly shareModalTitle: string;
  readonly shareModalSubtitle: string;
  readonly shareOfflineBadge: string;
  readonly shareLinkLabel: string;
  readonly shareCopyLink: string;
  readonly shareCopiedNotice: string;
  readonly shareQrFitsLabel: string;
  readonly shareQrTooLargeTitle: string;
  readonly shareQrTooLargeDesc: string;
  readonly shareStripPhotosAction: string;
  readonly shareIncludePhotosAction: string;
  readonly shareStrippedNotice: string;
  readonly shareLoadedNotice: string;
  readonly shareLoadError: string;
  readonly shareClose: string;

  // Wave 4 — Winter Update
  readonly btnToggleSnowOn: string;
  readonly btnToggleSnowOff: string;
  readonly btnWinterBook: string;
  readonly winterBookTitle: string;
  readonly winterSectionBadge: string;

  // Wave 7 — Offline "My Saved Worlds" Gallery & Print Sheet 3D Preview
  readonly librarySectionTitle: string;
  readonly librarySaveBtn: string;
  readonly libraryEmptyHint: string;
  readonly librarySavedNotice: string;
  readonly libraryStorageTightNotice: string;
  readonly libraryCountBadge: string;
  readonly libraryKindWorld: string;
  readonly libraryKindBook: string;
  readonly libraryOpenAction: string;
  readonly libraryRenameAction: string;
  readonly libraryDuplicateAction: string;
  readonly libraryDeleteAction: string;
  readonly libraryRenamePlaceholder: string;
  readonly libraryRenameConfirm: string;
  readonly libraryRenameCancel: string;
  readonly libraryCopySuffix: string;
  readonly libraryOpenedNotice: string;
  readonly libraryDuplicatedNotice: string;
  readonly libraryDeletedNotice: string;
  readonly libraryOpenError: string;
  readonly printPreview3dTitle: string;
  readonly printPreview3dCaption: string;
  readonly printPreview3dBookCaption: string;

  // Wave 8 — Stage Lighting Moods (1.0 Seasonal Complete)
  readonly moodMorning: string;
  readonly moodGolden: string;
  readonly moodTwilight: string;
  readonly moodWinter: string;

  // Wave 9 — Theme Picker, Continuous Resize & 1-Click Plaque
  readonly paletteThisWorld: string;
  readonly paletteAllWorlds: string;
  readonly paletteChooseTheme: string;
  readonly paletteAllThemesOption: string;
  readonly resizeShrink: string;
  readonly resizeGrow: string;
  readonly resizeReset: string;
  readonly resizeMaxSafe: string;
  readonly resizeMinSafe: string;
  readonly resizeAtLimitFold: string;
  readonly resizeAtLimitEdge: string;
  readonly resizeAtLimitNeighbor: string;
  readonly resizeHandleUniform: string;
  readonly resizeHandleHeight: string;
  readonly resizeHandleWidth: string;
  readonly captionAddPlaceholder: string;
  readonly captionClickToEdit: string;

  // Wave 11 + R15/R16 — Clean Cut-Outs, Fold-Guide & Independent Teacher Print Controls
  readonly printPreviewTabAll: string;
  readonly printPreviewTabCutouts: string;
  readonly printPreviewTabFoldGuide: string;
  readonly printCutoutSheetLabel: string;
  readonly printFoldGuideSheetLabel: string;
  readonly printSheetsHeading: string;
  readonly printToggleCutoutsTitle: string;
  readonly printToggleCutoutsHint: string;
  readonly printToggleFoldGuideTitle: string;
  readonly printToggleFoldGuideHint: string;
  readonly printFoldGuideOneSheetBadge: string;
  readonly printFoldGuideMultiSheetBadge: string;
  readonly printFoldGuideZeroSheetBadge: string;
  readonly printFoldGuideEmptyHint: string;
  readonly printQuickPdfBtn: string;
  readonly printQuickCutoutsPdfAria: string;
  readonly printQuickFoldGuidePdfAria: string;
  readonly printDownloadPdfCombined: string;
  readonly printDownloadPdfCutoutsOnly: string;
  readonly printDownloadPdfFoldGuideOnly: string;
  readonly printDownloadPdfNone: string;
  readonly printNowCombined: string;
  readonly printNowCutoutsOnly: string;
  readonly printNowFoldGuideOnly: string;
  readonly printNoSheetsSelected: string;
  readonly printCleanCutoutHint: string;
  readonly printDoNotCutHint: string;
  readonly bookIncludeFoldGuide: string;
  readonly budgetFoldGuideNote: string;
  readonly craftProFoldGuidesClean: string;
  readonly craftProFoldGuidesHelper: string;
  readonly batchCutoutCopiesLabel: string;
  readonly batchFoldGuideCopiesLabel: string;
  readonly batchFoldGuideHint: string;
  readonly batchDownloadFoldGuidesOnly: string;
  readonly batchPageOrderSummary: string;
  readonly batchPageOrderSummaryItem: string;
  readonly batchPageOrderFoldGuidesItem: string;
  readonly batchPageOrderCutoutsItem: string;
  readonly batchSummaryStatsDetailed: string;
  readonly batchZeroCopiesError: string;
  readonly batchIncludeFoldGuidePerEntry: string;

  // PBJLoops Launch — Fullscreen Toggle & Offline PWA Helper
  readonly btnFullscreenEnter: string;
  readonly btnFullscreenExit: string;
  readonly pwaInstallBtn: string;
  readonly pwaInstallShortBtn: string;
  readonly pwaInstallOfflineSubtitle: string;
  readonly pwaIosGuideTitle: string;
  readonly pwaIosGuideSubtitle: string;
  readonly pwaIosStep1: string;
  readonly pwaIosStep2: string;
  readonly pwaInAppBtn: string;
  readonly pwaInAppTitle: string;
  readonly pwaInAppSubtitle: string;
  readonly pwaInAppBody: string;
  readonly pwaCopyLinkBtn: string;
  readonly pwaCopyLinkDone: string;
  readonly pwaDismissHint: string;
  readonly pwaUpdateReadyMsg: string;
  readonly pwaUpdateRefreshBtn: string;
  readonly btnClose: string;
  readonly backupExportBtn: string;
  readonly backupImportBtn: string;
  readonly backupExportedToast: string;
  readonly backupImportedToast: string;
  readonly backupImportError: string;
  readonly printAttributionToggle: string;
  readonly printAttributionHint: string;

  // PBJLoops Studio About Modal
  readonly btnAbout: string;
  readonly aboutTitle: string;
  readonly aboutSubtitle: string;
  readonly aboutOfflineReady: string;
  readonly aboutOfflineActive: string;
  readonly aboutOfflineLocal: string;
  readonly aboutPrivacyNote: string;
  readonly aboutDataHeading: string;
  readonly aboutOpenSourceHeading: string;
  readonly aboutLicenseSummary: string;
  readonly aboutLinkGithub: string;
  readonly aboutLinkSupport: string;
  readonly aboutSupportNote: string;
  readonly aboutLinkImpressum: string;
  readonly aboutLinkPrivacy: string;

  // Foldorio v2.0 — Mobile-First Studio, Calm Print & 80 gsm Support
  readonly btnAddPieces: string;
  readonly btnDone: string;
  readonly btnViewOptions: string;
  readonly viewPopoverCameraLabel: string;
  readonly viewPopoverLightLabel: string;
  readonly printPaperAnyTip: string;
  readonly printPaper80Label: string;
  readonly printPhoneTabOptions: string;
  readonly printPhoneTabPreview: string;
  readonly printMoreSectionTitle: string;
  readonly libraryBackToScenes: string;
  readonly sceneSetActionsLabel: string;
  readonly topMenuProjectSection: string;
  readonly topMenuPrefsSection: string;
}

export type I18nKey = keyof I18nDictionary;
