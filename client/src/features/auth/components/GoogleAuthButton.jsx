import { useEffect, useRef, useState } from "react";
import { GoogleLogin } from "@react-oauth/google";

const GoogleAuthButton = ({ onSuccess, onError, text }) => {
  const wrapperRef = useRef(null);
  const [width, setWidth] = useState(320);

  useEffect(() => {
    const wrapper = wrapperRef.current;
    if (!wrapper) return undefined;

    const updateWidth = () => {
      const availableWidth = Math.floor(wrapper.getBoundingClientRect().width);
      if (availableWidth > 0) {
        setWidth(Math.min(400, Math.max(200, availableWidth)));
      }
    };

    updateWidth();
    const observer = new ResizeObserver(updateWidth);
    observer.observe(wrapper);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={wrapperRef} className="flex w-full justify-center">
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
    </div>
  );
};

export default GoogleAuthButton;
