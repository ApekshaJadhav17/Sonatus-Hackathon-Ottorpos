import time
from selenium import webdriver
from selenium.webdriver.chrome.service import Service
from selenium.webdriver.chrome.options import Options
from selenium.webdriver.common.by import By
from webdriver_manager.chrome import ChromeDriverManager

if __name__ == "__main__":
    options = Options()
    # Uncomment this to run headless
    # options.add_argument("--headless")

    # Automatically manage ChromeDriver
    service = Service(ChromeDriverManager().install())

    driver = webdriver.Chrome(service=service, options=options)

    try:
        driver.get("https://www.google.com")
        time.sleep(2)

        search_box = driver.find_element(By.NAME, "q")
        search_box.send_keys("ChromeDriver")
        search_box.submit()

        time.sleep(3)
    finally:
        driver.quit()
