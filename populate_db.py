import requests
import time
BACKEND_URL = "http://localhost:8000"

LINKS =  [
    {
        "link": "https://www.youtube.com/watch?v=grIuzesOwwU",
        "sharer" : "xun",
        "publish_to" : "team-technology",
        "tags" : [
            "ai",
        ]
    },
    {
        "link": "https://www.youtube.com/watch?v=3Kygpc3rCCo&t=1993s",
        "sharer" : "xuelin",
        "publish_to" : "team-technology",
        "tags" : [
            "ai",
        ]
    },
    {
        "link": "https://manus.im/blog/Context-Engineering-for-AI-Agents-Lessons-from-Building-Manus",
        "sharer" : "ihor bilyk",
        "publish_to" : "team-technology",
        "tags" : [
            "ai",
        ]
    },
    {
        "link": "https://www.youtube.com/watch?v=gEDl9C8s_-4&si=jtB6cP756xV2YiY6",
        "sharer" : "yu fang",
        "publish_to" : "team-technology",
        "tags" : [
            "ai", "context engineering"
        ]
    },
    {
        "link": "https://github.com/pynarrative/pynarrative",
        "sharer" : "yu fang",
        "publish_to" : "team-technology",
        "tags" : [
            "ai",
            "data visualization"
        ]
    },
    {
        "link": "https://www.youtube.com/watch?v=I9ZtkgYZnOw&si=os0AERs-o72fZbyP",
        "sharer" : "yu fang",
        "publish_to" : "team-technology",
        "tags" : [
            "ai",
            "data visualization"
        ]
    },
    {
        "link": "https://www.youtube.com/watch?v=grIuzesOwwU&si=jSi7NMT0kYG1HMlI",
        "sharer" : "yu fang",
        "publish_to" : "team-technology",
        "tags" : [
            "ai",
            "dspy"
        ]
    },
    {
        "link": "https://www.youtube.com/watch?v=8kMaTybvDUw&si=-WAIAkrRPF16w5zC",
        "sharer" : "yu fang",
        "publish_to" : "team-technology",
        "tags" : [
            "ai",
            "context engineering"
        ]
    },
    {
        "link": "https://www.youtube.com/watch?v=FJJTYQYB1JQ",
        "sharer" : "alex",
        "publish_to" : "team-technology",
        "tags" : [
            "algorithms",
        ]
    },
    {
        "link": "https://www.youtube.com/watch?v=_f7O3IfIR2k",
        "sharer" : "alex",
        "publish_to" : "team-technology",
        "tags" : [
            "security",
        ]
    },
    {
        "link": "https://cognition.ai/blog/dont-build-multi-agents",
        "sharer" : "xuelin",
        "publish_to" : "team-technology",
        "tags" : [
            "ai",
            "agents"
        ]
    },
    {
        "link": "https://www.anthropic.com/engineering/built-multi-agent-research-system",
        "sharer" : "ihor bilyk",
        "publish_to" : "team-technology",
        "tags" : [
            "ai",
            "agents"
        ]
    },
    {
        "link": "https://www.youtube.com/watch?v=5p248yoa3oE",
        "sharer" : "xunyi",
        "publish_to" : "team-technology",
        "tags" : [
            "ai",
        ]
    },
    {
        "link": "https://www.youtube.com/watch?v=OvufRkoD-D0",
        "sharer" : "xunyi",
        "publish_to" : "team-technology",
        "tags" : [
            "system design",
        ]
    },
    {
        "link": "https://www.youtube.com/watch?v=uq-JpclPQV4",
        "sharer" : "xunyi",
        "publish_to" : "team-technology",
        "tags" : [
            "system design",
        ]
    },
    {
        "link": "https://www.youtube.com/watch?v=Qd9tJ3H_hPE",
        "sharer" : "xunyi",
        "publish_to" : "team-technology",
        "tags" : [
            "system design",
        ]
    },
    {
        "link": "https://www.youtube.com/watch?v=9ngnCrBKWZA",
        "sharer" : "tanaya",
        "publish_to" : "team-technology",
        "tags" : [
            "cars",
        ]
    },
    {
        "link": "https://www.youtube.com/watch?v=8YIDOjD0oBI",
        "sharer" : "tanaya",
        "publish_to" : "team-technology",
        "tags" : [
            "cars",
        ]
    },
    {
        "link": "https://www.youtube.com/watch?v=G6IIMBxZK9o",
        "sharer" : "tanaya",
        "publish_to" : "team-technology",
        "tags" : [
            "cars",
            "podcast"
        ]
    },
    {
        "link": "https://www.youtube.com/watch?v=nkQxTG-yJ4s",
        "sharer" : "tanaya",
        "publish_to" : "team-technology",
        "tags" : [
            "cars",
            "podcast"
        ]
    },
    {
        "link": "https://www.youtube.com/watch?v=QISi99vB-xs",
        "sharer" : "tanaya",
        "publish_to" : "team-technology",
        "tags" : [
            "cars",
            "podcast"
        ]
    },
    {
        "link": "https://www.youtube.com/watch?v=NE6wSs96Q7Q",
        "sharer" : "tanaya",
        "publish_to" : "team-technology",
        "tags" : [
            "cars",
            "podcast"
        ]
    },
    {
        "link": "https://www.youtube.com/watch?v=QcBzgIwHdi0",
        "sharer" : "tanaya",
        "publish_to" : "team-technology",
        "tags" : [
            "cars",
            "podcast"
        ]
    },
    {
        "link": "https://www.netguru.com/glossary/react-native",
        "sharer" : "apeksha",
        "publish_to" : "team-technology",
        "tags" : [
            "frontend",
        ]
    },
    {
        "link": "https://www.callstack.com/bloge",
        "sharer" : "apeksha",
        "publish_to" : "team-technology",
        "tags" : [
            "frontend",
        ]
    },
    {
        "link": "https://medium.com/front-end-weekly/how-does-react-native-work-understanding-the-architecture-d9d714e402e0",
        "sharer" : "apeksha",
        "publish_to" : "team-technology",
        "tags" : [
            "frontend",
        ]
    },
    {
        "link": "https://www.joshwcomeau.com/css/interactive-guide-to-flexbox/",
        "sharer" : "apeksha",
        "publish_to" : "team-technology",
        "tags" : [
            "frontend",
        ]
    },
    {
        "link": "https://overreacted.io/how-imports-work-in-rsc/",
        "sharer" : "apeksha",
        "publish_to" : "team-technology",
        "tags" : [
            "frontend",
        ]
    },
    {
        "link": "https://janhesters.com/blog/javascript-promises-explained-but-on-a-senior-level",
        "sharer" : "apeksha",
        "publish_to" : "team-technology",
        "tags" : [
            "frontend",
        ]
    },
]

EVENTS = [
    {
        "sharer": "xun",
        "name": "Badminton Session",
        "start_time": "8/07 15:00",
        "end_time": "8/8 17:00",
        "description": "Casual badminton session at Fremont",
    },
    {
        "sharer": "ryan",
        "name": "Ice Skate and Fall Session",
        "start_time": "11/07 15:00",
        "end_time": "11/8 17:00",
        "description": "Casual badminton session at Fremont",
    },
]

for link in LINKS:
    response = requests.post(f"{BACKEND_URL}/upload", json=link)
    time.sleep(60)
    if response.status_code == 200:
        print(f"Link added successfully: {response.json()}")
    else:
        print(f"Failed to add link: {response.status_code} - {response.text}")

for event in EVENTS:
    response = requests.post(f"{BACKEND_URL}/events", json=event)
    if response.status_code == 200:
        print(f"Event created successfully: {response.json()}")
    else:
        print(f"Failed to create event: {response.status_code} - {response.text}")

if __name__ == "__main__":
    pass