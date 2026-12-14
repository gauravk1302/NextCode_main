export const getTaskType = (message = "") => {
  const text = message.toLowerCase().trim();

  // DEBUG
  if (
    text.includes("fix") ||
    text.includes("error") ||
    text.includes("bug") ||
    text.includes("debug") ||
    text.includes("not working") ||
    text.includes("doesn't work") ||
    text.includes("issue")
  ) {
    return "debug";
  }

  // SMALL EDIT
  if (
    text.includes("change") ||
    text.includes("update") ||
    text.includes("modify") ||
    text.includes("rename") ||
    text.includes("remove") ||
    text.includes("add button") ||
    text.includes("change color") ||
    text.includes("change text") ||
    text.includes("make it")
  ) {
    return "small_edit";
  }

  // NEW PROJECT
  if (
    text.includes("create") ||
    text.includes("build") ||
    text.includes("make") ||
    text.includes("develop") ||
    text.includes("generate") ||
    text.includes("website") ||
    text.includes("application") ||
    text.includes("app") ||
    text.includes("project")
  ) {
    return "plan";
  }

  // DEFAULT
  return "code";
};