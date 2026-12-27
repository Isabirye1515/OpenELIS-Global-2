import React, {
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useLocation } from "react-router-dom";
import ApplicationContextContext from "../../ApplicationContextContext";
import UserSessionDetailsContext from "../../UserSessionDetailsContext";
import { ConfigurationContext } from "../layout/contexts";

export const UNKNOWN = "UNKNOWN";

export function resolveRouteContext(pathname, routeMetadata = null) {
  if (routeMetadata?.module && routeMetadata?.screen) {
    return {
      module: routeMetadata.module,
      screen: routeMetadata.screen,
      menuElementId: routeMetadata.menuElementId || null,
    };
  }

  const moduleMatch = /^\/m\/([^/]+)/.exec(pathname);
  if (moduleMatch) {
    return {
      module: moduleMatch[1],
      screen: UNKNOWN,
      menuElementId: null,
    };
  }

  return {
    module: pathname === "/login" ? "AUTH" : "CORE",
    screen: UNKNOWN,
    menuElementId: null,
  };
}

export function buildApplicationContext({
  authenticated = false,
  userId = null,
  roles = [],
  permissions = [],
  pathname = "/",
  search = "",
  appVersion = null,
  routeMetadata = null,
  workflowContext = null,
  activityContext = null,
} = {}) {
  const routeContext = resolveRouteContext(pathname, routeMetadata);
  return {
    userContext: {
      authenticated: Boolean(authenticated),
      userId: authenticated ? userId : null,
      roles: authenticated ? [...roles] : [],
      permissions: authenticated ? [...permissions] : [],
    },
    applicationContext: {
      module: routeContext.module,
      screen: routeContext.screen,
      menuElementId: routeContext.menuElementId,
      route: pathname,
      version: appVersion || null,
    },
    workflowContext: workflowContext || {
      workflowId: null,
      currentStep: null,
      userActivity: null,
      workflowState: null,
    },
    activityContext: activityContext || {
      action: "route_change",
      entityType: null,
      entityId: null,
      validationErrors: [],
      events: [],
    },
  };
}

export default function ApplicationContextProvider({ children }) {
  const location = useLocation();
  const { userSessionDetails } = useContext(UserSessionDetailsContext);
  const configurationContext = useContext(ConfigurationContext);
  const [workflowOverride, setWorkflowOverride] = useState(null);
  const [activityOverride, setActivityOverride] = useState(null);
  const [routeMetadataState, setRouteMetadataState] = useState(null);
  const routeMetadata =
    routeMetadataState?.pathname === location.pathname
      ? routeMetadataState.metadata
      : null;

  useEffect(() => {
    setWorkflowOverride(null);
    setActivityOverride(null);
  }, [location.pathname, location.search]);

  const appVersion =
    configurationContext?.configurationProperties?.releaseNumber || null;

  const baseContext = useMemo(
    () =>
      buildApplicationContext({
        authenticated: Boolean(userSessionDetails?.authenticated),
        userId: userSessionDetails?.userId || null,
        roles: userSessionDetails?.roles || [],
        permissions: userSessionDetails?.permissions || [],
        pathname: location.pathname,
        search: location.search,
        appVersion,
        routeMetadata,
      }),
    [
      appVersion,
      location.pathname,
      location.search,
      routeMetadata,
      userSessionDetails?.authenticated,
      userSessionDetails?.permissions,
      userSessionDetails?.roles,
      userSessionDetails?.userId,
    ],
  );

  const context = useMemo(
    () =>
      buildApplicationContext({
        authenticated: baseContext.userContext.authenticated,
        userId: baseContext.userContext.userId,
        roles: baseContext.userContext.roles,
        permissions: baseContext.userContext.permissions,
        pathname: location.pathname,
        search: location.search,
        appVersion,
        routeMetadata,
        workflowContext: workflowOverride,
        activityContext: activityOverride,
      }),
    [
      activityOverride,
      appVersion,
      baseContext,
      location.pathname,
      location.search,
      routeMetadata,
      workflowOverride,
    ],
  );

  const setRouteContext = useCallback(
    (metadata) => {
      setRouteMetadataState((current) => {
        const sameRoute = current?.pathname === location.pathname;
        const sameMetadata =
          sameRoute &&
          current.metadata?.module === metadata?.module &&
          current.metadata?.screen === metadata?.screen &&
          current.metadata?.menuElementId === metadata?.menuElementId;
        return sameMetadata
          ? current
          : { pathname: location.pathname, metadata };
      });
    },
    [location.pathname],
  );

  const setWorkflowContext = useCallback((update) => {
    setWorkflowOverride((current) => ({
      workflowId: current?.workflowId || null,
      currentStep: current?.currentStep || null,
      userActivity: current?.userActivity || null,
      workflowState: current?.workflowState || null,
      ...(update || {}),
    }));
  }, []);

  const setActivityContext = useCallback((update) => {
    setActivityOverride((current) => ({
      action: current?.action || null,
      entityType: current?.entityType || null,
      entityId: null,
      validationErrors: current?.validationErrors || [],
      events: current?.events || [],
      ...(update || {}),
      entityId: update?.entityId ?? null,
    }));
  }, []);

  const clearWorkflowContext = useCallback(() => setWorkflowOverride(null), []);
  const clearActivityContext = useCallback(() => setActivityOverride(null), []);

  const value = useMemo(
    () => ({
      context,
      setRouteContext,
      setWorkflowContext,
      setActivityContext,
      clearWorkflowContext,
      clearActivityContext,
    }),
    [
      context,
      setRouteContext,
      setWorkflowContext,
      setActivityContext,
      clearWorkflowContext,
      clearActivityContext,
    ],
  );

  return (
    <ApplicationContextContext.Provider value={value}>
      {children}
    </ApplicationContextContext.Provider>
  );
}
