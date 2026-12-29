import { useLayoutEffect, useRef, useState } from "react";
import { GoogleLogin, useGoogleOAuth } from "@react-oauth/google";

const GoogleAuthButton = ({ onSuccess, onError, text }) => {
  const wrapperRef = useRef(null);
  const [width, setWidth] = useState(null);
  const [isButtonReady, setIsButtonReady] = useState(false);
  const { scriptLoadedSuccessfully } = useGoogleOAuth();

  useLayoutEffect(() => {
    const wrapper = wrapperRef.current;
    if (!wrapper) return undefined;

    const updateWidth = () => {
      const availableWidth = Math.floor(wrapper.getBoundingClientRect().width);
      if (availableWidth > 0) {
        const nextWidth = Math.min(400, Math.max(200, availableWidth));
        setWidth((currentWidth) => currentWidth === nextWidth ? currentWidth : nextWidth);
      }
    };

    updateWidth();
    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", updateWidth);
      return () => window.removeEventListener("resize", updateWidth);
    }

    const observer = new ResizeObserver(updateWidth);
    observer.observe(wrapper);
    return () => observer.disconnect();
  }, []);

  useLayoutEffect(() => {
    if (width === null || !scriptLoadedSuccessfully) return undefined;

    const wrapper = wrapperRef.current;
    if (!wrapper) return undefined;
    if (typeof MutationObserver === "undefined") {
      setIsButtonReady(true);
      return undefined;
    }

    setIsButtonReady(false);
    let observedFrame = null;
    let timeoutId;
    let hasRevealed = false;
    const observer = new MutationObserver(() => {
      const frame = wrapper.querySelector("iframe");
      if (!frame || frame === observedFrame) return;

      observedFrame = frame;
      frame.addEventListener("load", revealButton, { once: true });
    });
    const revealButton = () => {
      if (hasRevealed) return;
      hasRevealed = true;
      window.clearTimeout(timeoutId);
      observer.disconnect();
      setIsButtonReady(true);
    };

    observer.observe(wrapper, { childList: true, subtree: true });
    const existingFrame = wrapper.querySelector("iframe");
    if (existingFrame) {
      observedFrame = existingFrame;
      existingFrame.addEventListener("load", revealButton, { once: true });
    }
    timeoutId = window.setTimeout(revealButton, 1500);

    return () => {
      window.clearTimeout(timeoutId);
      observer.disconnect();
      if (observedFrame) observedFrame.removeEventListener("load", revealButton);
    };
  }, [scriptLoadedSuccessfully, width]);

  return (
    <div
      ref={wrapperRef}
      className="flex min-h-8 w-full justify-center"
      aria-busy={!isButtonReady}
      style={{ visibility: isButtonReady ? "visible" : "hidden" }}
    >
      {width !== null && (
        <GoogleLogin
          onSuccess={onSuccess}
          onError={onError}
          theme="outline"
          size="medium"
          text={text}
          shape="rectangular"
          logo_alignment="left"
          width={String(width)}
          containerProps={{ style: { colorScheme: "light" } }}
        />
      )}
    </div>
  );
};

export default GoogleAuthButton;
