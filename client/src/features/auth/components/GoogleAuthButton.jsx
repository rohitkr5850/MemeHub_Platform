import { useLayoutEffect, useRef, useState } from "react";
import { GoogleLogin } from "@react-oauth/google";

const GoogleAuthButton = ({ onSuccess, onError, text }) => {
  const wrapperRef = useRef(null);
  const [width, setWidth] = useState(null);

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

  return (
    <div
      ref={wrapperRef}
      className="flex h-8 w-full shrink-0 items-center justify-center overflow-hidden"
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
