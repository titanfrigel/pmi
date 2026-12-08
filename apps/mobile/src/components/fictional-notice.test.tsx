import { render, screen } from "@testing-library/react-native";
import { FictionalNotice } from "./fictional-notice";

describe("FictionalNotice", () => {
  it("states that the partnerships are fictional, in English and French", async () => {
    await render(<FictionalNotice />);
    const notice = screen.getByText(/Educational project: fictional partnerships/);
    expect(notice).toHaveProp("accessibilityRole", "text");
    const french = screen.getByText("« Projet pédagogique : partenariats fictifs »");
    expect(french).toHaveProp("accessibilityLanguage", "fr");
  });
});
