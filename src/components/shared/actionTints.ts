/**
 * Action buttons with their own colour (tokens --action-<name> in globals.css): a soft tint
 * behind, the icon, text and border in the colour. Add to an outline Button's className.
 */
export const ACTION_TINTS = {
  compare:
    "border-action-compare/30 bg-action-compare/10 text-action-compare hover:bg-action-compare/20 hover:text-action-compare",
  workspace:
    "border-action-workspace/30 bg-action-workspace/10 text-action-workspace hover:bg-action-workspace/20 hover:text-action-workspace",
  assign:
    "border-action-assign/30 bg-action-assign/10 text-action-assign hover:bg-action-assign/20 hover:text-action-assign",
  edit: "border-action-edit/30 bg-action-edit/10 text-action-edit hover:bg-action-edit/20 hover:text-action-edit",
  share: "border-action-share/30 bg-action-share/10 text-action-share hover:bg-action-share/20 hover:text-action-share",
  menu: "border-action-menu/30 bg-action-menu/10 text-action-menu hover:bg-action-menu/20 hover:text-action-menu",
} as const;
