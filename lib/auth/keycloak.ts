import Keycloak from "keycloak-js";

let keycloak: Keycloak | null = null;
let initialization: Promise<boolean> | null = null;

export function getKeycloak() {
  if (!keycloak) {
    keycloak = new Keycloak({
      url: process.env.NEXT_PUBLIC_KEYCLOAK_URL ?? "http://localhost:8080",
      realm: process.env.NEXT_PUBLIC_KEYCLOAK_REALM ?? "threadline",
      clientId:
        process.env.NEXT_PUBLIC_KEYCLOAK_CLIENT_ID ?? "threadline-web",
    });
  }
  return keycloak;
}

export function initializeKeycloak() {
  if (!initialization) {
    const client = getKeycloak();
    initialization = client.init({
      onLoad: "check-sso",
      pkceMethod: "S256",
      checkLoginIframe: false,
      silentCheckSsoRedirectUri: `${window.location.origin}/silent-check-sso.html`,
    });
  }
  return initialization;
}

export function safeReturnPath(path: string | null | undefined) {
  if (!path || !path.startsWith("/") || path.startsWith("//")) {
    return "/projects";
  }
  return path;
}
