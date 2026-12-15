'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { NavigationGroup } from './navigation-data';

const MENU_CONTENT_SWAP_DELAY_MS = 120;
const MENU_OPEN_HOVER_DELAY_MS = 150;
const MENU_CLOSE_HOVER_DELAY_MS = 220;

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), summary, [tabindex]:not([tabindex="-1"])';

const getFocusableItems = (container: HTMLElement | null): HTMLElement[] =>
  Array.from(container?.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR) || []).filter(
    element =>
      !element.hasAttribute('disabled') &&
      !element.closest('[aria-hidden="true"]') &&
      element.getClientRects().length > 0,
  );

export function useHeaderMenus(visibleNavigationGroups: NavigationGroup[], pathname: string) {
  const [openGroup, setOpenGroup] = useState<string | null>(null);
  const [panelGroup, setPanelGroup] = useState<NavigationGroup | null>(null);
  const [panelContentVisible, setPanelContentVisible] = useState(true);
  const [pendingFocusGroup, setPendingFocusGroup] = useState<string | null>(null);

  const navRef = useRef<HTMLElement>(null);
  const desktopTriggerRef = useRef<HTMLAnchorElement | null>(null);
  const restoringDesktopFocusRef = useRef(false);
  const openGroupRef = useRef<string | null>(openGroup);
  openGroupRef.current = openGroup;
  const openTimerRef = useRef<number | null>(null);
  const closeTimerRef = useRef<number | null>(null);
  const contentSwapTimerRef = useRef<number | null>(null);
  const contentFrameRef = useRef<number | null>(null);

  const clearInteractionTimers = useCallback(() => {
    if (openTimerRef.current !== null) window.clearTimeout(openTimerRef.current);
    if (closeTimerRef.current !== null) window.clearTimeout(closeTimerRef.current);
    openTimerRef.current = null;
    closeTimerRef.current = null;
  }, []);

  const clearContentTransition = useCallback(() => {
    if (contentSwapTimerRef.current !== null) window.clearTimeout(contentSwapTimerRef.current);
    if (contentFrameRef.current !== null) window.cancelAnimationFrame(contentFrameRef.current);
    contentSwapTimerRef.current = null;
    contentFrameRef.current = null;
  }, []);

  const revealPanelContent = useCallback(() => {
    contentFrameRef.current = window.requestAnimationFrame(() => {
      contentFrameRef.current = window.requestAnimationFrame(() => {
        setPanelContentVisible(true);
        contentFrameRef.current = null;
      });
    });
  }, []);

  const prepareGroupActivation = useCallback(
    (groupId: string, trigger: HTMLAnchorElement) => {
      if (restoringDesktopFocusRef.current) return undefined;
      const nextGroup = visibleNavigationGroups.find(group => group.id === groupId);
      if (!nextGroup) return undefined;
      clearInteractionTimers();
      desktopTriggerRef.current = trigger;
      return nextGroup;
    },
    [clearInteractionTimers, visibleNavigationGroups],
  );

  const activateGroup = useCallback(
    (groupId: string, trigger: HTMLAnchorElement) => {
      const nextGroup = prepareGroupActivation(groupId, trigger);
      if (!nextGroup) return;

      setPendingFocusGroup(null);
      if (openGroup && panelGroup && panelGroup.id !== groupId) {
        clearContentTransition();
        setPanelContentVisible(false);
        contentSwapTimerRef.current = window.setTimeout(() => {
          setPanelGroup(nextGroup);
          contentSwapTimerRef.current = null;
          revealPanelContent();
        }, MENU_CONTENT_SWAP_DELAY_MS);
      } else {
        clearContentTransition();
        setPanelGroup(nextGroup);
        setPanelContentVisible(true);
        if (!panelGroup) {
          contentFrameRef.current = window.requestAnimationFrame(() => {
            contentFrameRef.current = window.requestAnimationFrame(() => {
              setOpenGroup(groupId);
              contentFrameRef.current = null;
            });
          });
          return;
        }
      }
      setOpenGroup(groupId);
    },
    [clearContentTransition, openGroup, panelGroup, prepareGroupActivation, revealPanelContent],
  );

  const openGroupAndFocusFirstLink = useCallback(
    (groupId: string, trigger: HTMLAnchorElement) => {
      const nextGroup = prepareGroupActivation(groupId, trigger);
      if (!nextGroup) return;

      clearContentTransition();
      setPendingFocusGroup(groupId);
      setPanelGroup(nextGroup);
      setPanelContentVisible(true);
      setOpenGroup(groupId);
    },
    [clearContentTransition, prepareGroupActivation],
  );

  const scheduleOpen = useCallback(
    (groupId: string, trigger: HTMLAnchorElement) => {
      clearInteractionTimers();
      if (openGroupRef.current === groupId) return;
      if (openGroupRef.current) {
        activateGroup(groupId, trigger);
        return;
      }
      openTimerRef.current = window.setTimeout(() => {
        openTimerRef.current = null;
        activateGroup(groupId, trigger);
      }, MENU_OPEN_HOVER_DELAY_MS);
    },
    [activateGroup, clearInteractionTimers],
  );

  const cancelScheduledOpen = useCallback(() => {
    if (openTimerRef.current !== null) window.clearTimeout(openTimerRef.current);
    openTimerRef.current = null;
  }, []);

  const closeDesktopMenu = useCallback(() => {
    clearInteractionTimers();
    clearContentTransition();
    desktopTriggerRef.current = null;
    setPendingFocusGroup(null);
    setPanelContentVisible(true);
    setOpenGroup(null);
  }, [clearContentTransition, clearInteractionTimers]);

  const scheduleClose = useCallback(() => {
    clearInteractionTimers();
    closeTimerRef.current = window.setTimeout(closeDesktopMenu, MENU_CLOSE_HOVER_DELAY_MS);
  }, [clearInteractionTimers, closeDesktopMenu]);

  const cancelScheduledClose = useCallback(() => {
    if (closeTimerRef.current !== null) window.clearTimeout(closeTimerRef.current);
    closeTimerRef.current = null;
  }, []);

  useEffect(() => {
    closeDesktopMenu();
  }, [pathname, closeDesktopMenu]);

  useEffect(() => {
    if (!pendingFocusGroup || openGroup !== pendingFocusGroup || panelGroup?.id !== pendingFocusGroup) return;
    const panel = navRef.current?.querySelector<HTMLElement>('#desktop-menu-panel') ?? null;
    getFocusableItems(panel)[0]?.focus({ preventScroll: true });
    setPendingFocusGroup(null);
  }, [openGroup, panelGroup, pendingFocusGroup]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || (event.target instanceof Element && event.target.closest('[role="dialog"]'))) {
        return;
      }
      if (event.key === 'Escape' && openGroupRef.current) {
        const desktopTrigger = desktopTriggerRef.current;
        closeDesktopMenu();
        if (desktopTrigger) {
          event.preventDefault();
          restoringDesktopFocusRef.current = true;
          desktopTrigger.focus({ preventScroll: true });
          restoringDesktopFocusRef.current = false;
        }
      }
    };

    const onPointerDown = (event: PointerEvent) => {
      if (!navRef.current?.contains(event.target as Node)) closeDesktopMenu();
    };

    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onPointerDown);

    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onPointerDown);
      clearInteractionTimers();
      clearContentTransition();
    };
  }, [clearContentTransition, clearInteractionTimers, closeDesktopMenu]);

  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 1024px)');
    const handleResize = () => {
      if (!desktop.matches) closeDesktopMenu();
    };
    desktop.addEventListener('change', handleResize);
    return () => desktop.removeEventListener('change', handleResize);
  }, [closeDesktopMenu]);

  return {
    openGroup,
    panelGroup,
    panelContentVisible,
    navRef,
    activateGroup,
    openGroupAndFocusFirstLink,
    scheduleOpen,
    cancelScheduledOpen,
    closeDesktopMenu,
    scheduleClose,
    cancelScheduledClose,
  };
}
