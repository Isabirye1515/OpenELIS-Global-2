import { createContext } from "react";

const ApplicationContextContext = createContext({
  context: null,
  setRouteContext: () => {},
  setWorkflowContext: () => {},
  setActivityContext: () => {},
  clearWorkflowContext: () => {},
  clearActivityContext: () => {},
});

export default ApplicationContextContext;
