import React from "react";
import { MemoryRouter, useHistory, useLocation } from "react-router-dom";
import { fireEvent, render, screen } from "@testing-library/react";
import "@testing-library/jest-dom";
import ApplicationContextContext from "../../ApplicationContextContext";
import UserSessionDetailsContext from "../../UserSessionDetailsContext";
import { ConfigurationContext } from "../layout/contexts";
import ApplicationContextProvider, {
  buildApplicationContext,
  resolveRouteContext,
} from "./ApplicationContextProvider";

describe("application context", () => {
  it("does not expose identity or roles to an unauthenticated session", () => {
    const context = buildApplicationContext({
      authenticated: false,
      userId: "secret-user",
      roles: ["GLOBAL_ADMIN"],
      permissions: ["sensitive.permission"],
      pathname: "/SampleShipment/receive",
    });

    expect(context.userContext).toEqual({
      authenticated: false,
      userId: null,
      roles: [],
      permissions: [],
    });
  });

  it("uses route metadata without assigning workflow ownership", () => {
    const routeMetadata = {
      module: "SPECIMEN",
      screen: "SPECIMEN_RECEPTION",
      menuElementId: "menu_sample_shipment",
    };
    const route = resolveRouteContext("/SampleShipment/receive", routeMetadata);
    const context = buildApplicationContext({
      authenticated: true,
      userId: "42",
      roles: ["RECEPTION"],
      permissions: ["qa.view.overview"],
      pathname: "/SampleShipment/receive",
      search: "?ignored=test",
      appVersion: "3.6.0",
      routeMetadata,
    });

    expect(route).toEqual({
      module: "SPECIMEN",
      screen: "SPECIMEN_RECEPTION",
      menuElementId: "menu_sample_shipment",
    });
    expect(context.applicationContext).toEqual({
      module: "SPECIMEN",
      screen: "SPECIMEN_RECEPTION",
      menuElementId: "menu_sample_shipment",
      route: "/SampleShipment/receive",
      version: "3.6.0",
    });
    expect(context.activityContext.entityId).toBeNull();
  });

  it("marks unknown routes and module routes without exposing route entity ids", () => {
    expect(resolveRouteContext("/unverified/path")).toEqual({
      module: "CORE",
      screen: "UNKNOWN",
      menuElementId: null,
    });
    expect(resolveRouteContext("/m/workflow-assistant")).toEqual({
      module: "workflow-assistant",
      screen: "UNKNOWN",
      menuElementId: null,
    });
  });

  it("updates through React Router navigation and resets activity on route change", async () => {
    function NavigateButton() {
      const history = useHistory();
      return (
        <button
          type="button"
          onClick={() => history.push("/next")}
          data-testid="navigate"
        >
          Navigate
        </button>
      );
    }

    function NavigateProbe() {
      const value = React.useContext(ApplicationContextContext);
      return (
        <div data-testid="context-route">
          {value.context.applicationContext.route}:
          {value.context.applicationContext.menuElementId || "none"}
        </div>
      );
    }

    function SetRouteContextButton() {
      const { setRouteContext } = React.useContext(ApplicationContextContext);
      return (
        <button
          type="button"
          onClick={() =>
            setRouteContext({
              module: "SPECIMEN",
              screen: "SPECIMEN_RECEPTION",
              menuElementId: "menu_sample_shipment",
            })
          }
          data-testid="set-route-context"
        >
          Set context
        </button>
      );
    }

    function Harness() {
      return (
        <MemoryRouter initialEntries={["/SampleShipment/receive"]}>
          <UserSessionDetailsContext.Provider
            value={{
              userSessionDetails: {
                authenticated: true,
                userId: "42",
                roles: ["RECEPTION"],
                permissions: [],
              },
            }}
          >
            <ConfigurationContext.Provider
              value={{
                configurationProperties: { releaseNumber: "3.6.0" },
              }}
            >
              <ApplicationContextProvider>
                <NavigateButton />
                <SetRouteContextButton />
                <NavigateProbe />
              </ApplicationContextProvider>
            </ConfigurationContext.Provider>
          </UserSessionDetailsContext.Provider>
        </MemoryRouter>
      );
    }

    render(<Harness />);
    fireEvent.click(screen.getByTestId("set-route-context"));
    expect(await screen.findByTestId("context-route")).toHaveTextContent(
      "/SampleShipment/receive:menu_sample_shipment",
    );
    fireEvent.click(screen.getByTestId("navigate"));
    expect(await screen.findByTestId("context-route")).toHaveTextContent(
      "/next:none",
    );
  });
});
