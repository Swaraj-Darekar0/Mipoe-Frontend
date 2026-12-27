import React, { createContext, useContext, useState, useEffect, useMemo, useCallback } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import type { Persona } from "./personaContent";

import type { BrandMode } from "./brandHeroData";

interface PersonaContextValue {
  persona: Persona;
  setPersona: (persona: Persona) => void;
  togglePersona: () => void;
  brandMode: BrandMode;
  setBrandMode: (mode: BrandMode) => void;
  toggleBrandMode: () => void;
  hasInteractedBrandPill: boolean;
  setHasInteractedBrandPill: (val: boolean) => void;
}

const PersonaContext = createContext<PersonaContextValue | null>(null);

interface PersonaProviderProps {
  children: React.ReactNode;
  initialPersona?: Persona;
}

export const PersonaProvider: React.FC<PersonaProviderProps> = ({ children, initialPersona }) => {
  const location = useLocation();
  const navigate = useNavigate();

  const resolvePersonaFromLocation = useCallback((): Persona => {
    if (initialPersona) return initialPersona;

    const path = location.pathname.toLowerCase();
    if (path === "/brand" || path === "/brands") return "brand";
    if (path === "/creator" || path === "/creators") return "creator";

    const params = new URLSearchParams(location.search);
    const queryParam = params.get("role") || params.get("persona");
    if (queryParam === "brand") return "brand";
    if (queryParam === "creator") return "creator";

    try {
      const stored = sessionStorage.getItem("wescroll_active_persona");
      if (stored === "brand" || stored === "creator") return stored;
    } catch {}

    return "creator";
  }, [initialPersona, location.pathname, location.search]);

  const [persona, setPersonaState] = useState<Persona>(resolvePersonaFromLocation);
  const [brandMode, setBrandMode] = useState<BrandMode>("traditional");
  const [hasInteractedBrandPill, setHasInteractedBrandPill] = useState<boolean>(false);

  // Sync state if user navigates back/forward via browser history or updates the URL
  useEffect(() => {
    const resolved = resolvePersonaFromLocation();
    if (resolved !== persona) {
      setPersonaState(resolved);
    }
  }, [resolvePersonaFromLocation, persona]);

  const setPersona = useCallback(
    (newPersona: Persona) => {
      setPersonaState(newPersona);
      try {
        sessionStorage.setItem("wescroll_active_persona", newPersona);
      } catch {}

      const path = location.pathname.toLowerCase();
      const isHomeRoute =
        path === "/" ||
        path === "/creator" ||
        path === "/brand" ||
        path === "/creators" ||
        path === "/brands";

      if (isHomeRoute) {
        const targetPath = newPersona === "brand" ? "/brand" : "/creator";
        if (path !== targetPath) {
          navigate(targetPath);
        }
      }
    },
    [location.pathname, navigate]
  );

  const togglePersona = useCallback(() => {
    setPersona(persona === "creator" ? "brand" : "creator");
  }, [persona, setPersona]);

  const value = useMemo<PersonaContextValue>(
    () => ({
      persona,
      setPersona,
      togglePersona,
      brandMode,
      setBrandMode,
      toggleBrandMode: () => setBrandMode((prev) => (prev === "traditional" ? "wescroll" : "traditional")),
      hasInteractedBrandPill,
      setHasInteractedBrandPill,
    }),
    [persona, setPersona, togglePersona, brandMode, hasInteractedBrandPill]
  );

  return <PersonaContext.Provider value={value}>{children}</PersonaContext.Provider>;
};

export const useOptionalPersona = (): PersonaContextValue | null => {
  return useContext(PersonaContext);
};

export const usePersona = (): PersonaContextValue => {
  const ctx = useContext(PersonaContext);
  if (!ctx) {
    throw new Error("usePersona must be used within a PersonaProvider");
  }
  return ctx;
};
