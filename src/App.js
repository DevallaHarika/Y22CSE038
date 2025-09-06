import React, { useState, useEffect } from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Link,
  useParams,
} from "react-router-dom";
import {
  AppBar,
  Toolbar,
  Button,
  Card,
  CardContent,
  Typography,
  Grid,
  TextField,
} from "@mui/material";
import { v4 as uuidv4 } from "uuid";

/* ----------------- Logger ------------------ */
class Logger {
  constructor() {
    this.logs = [];
  }
  log(event, details) {
    const entry = {
      event,
      details,
      timestamp: new Date().toISOString(),
    };
    this.logs.push(entry);
  }
  getLogs() {
    return this.logs;
  }
}
const AppLogger = new Logger();

/* ----------------- LocalStorage Utils ------------------ */
const saveData = (key, value) => {
  localStorage.setItem(key, JSON.stringify(value));
};
const getData = (key) => {
  const data = localStorage.getItem(key);
  return data ? JSON.parse(data) : null;
};

/* ----------------- Validator ------------------ */
const isValidUrl = (url) => {
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
};

/* ----------------- URL Shortener Page ------------------ */
const UrlShortener = () => {
  const [urls, setUrls] = useState([{ longUrl: "", validity: "", shortcode: "" }]);
  const [results, setResults] = useState(getData("shortUrls") || []);

  const handleChange = (index, field, value) => {
    const newUrls = [...urls];
    newUrls[index][field] = value;
    setUrls(newUrls);
  };

  const addUrlField = () => {
    if (urls.length < 5) {
      setUrls([...urls, { longUrl: "", validity: "", shortcode: "" }]);
    }
  };

  const shortenUrls = () => {
    const newResults = [];
    urls.forEach((entry) => {
      if (!isValidUrl(entry.longUrl)) {
        alert("Invalid URL: " + entry.longUrl);
        return;
      }

      const code = entry.shortcode || uuidv4().slice(0, 6);
      const expiry = new Date(
        Date.now() + (entry.validity ? entry.validity : 30) * 60000
      );

      const newEntry = {
        id: uuidv4(),
        longUrl: entry.longUrl,
        shortUrl: `http://localhost:3000/${code}`,
        shortcode: code,
        expiry,
        clicks: [],
      };

      AppLogger.log("Shortened URL Created", newEntry);
      newResults.push(newEntry);
    });

    const updated = [...results, ...newResults];
    setResults(updated);
    saveData("shortUrls", updated);
  };

  return (
    <Card className="m-4">
      <CardContent>
        <Typography variant="h5">URL Shortener</Typography>

        {urls.map((entry, index) => (
          <Grid container spacing={2} key={index} className="my-2">
            <Grid item xs={12} md={4}>
              <TextField
                fullWidth
                label="Long URL"
                value={entry.longUrl}
                onChange={(e) => handleChange(index, "longUrl", e.target.value)}
              />
            </Grid>
            <Grid item xs={12} md={3}>
              <TextField
                fullWidth
                label="Validity (minutes)"
                type="number"
                value={entry.validity}
                onChange={(e) => handleChange(index, "validity", e.target.value)}
              />
            </Grid>
            <Grid item xs={12} md={3}>
              <TextField
                fullWidth
                label="Custom Shortcode"
                value={entry.shortcode}
                onChange={(e) => handleChange(index, "shortcode", e.target.value)}
              />
            </Grid>
          </Grid>
        ))}

        <Button
          onClick={addUrlField}
          variant="outlined"
          disabled={urls.length >= 5}
        >
          + Add URL
        </Button>
        <Button
          onClick={shortenUrls}
          variant="contained"
          color="primary"
          className="mx-2"
        >
          Shorten
        </Button>

        <Typography variant="h6" className="mt-4">
          Results:
        </Typography>
        {results.map((res) => (
          <Typography key={res.id}>
            {res.longUrl} →{" "}
            <a href={res.shortUrl} target="_blank" rel="noreferrer">
              {res.shortUrl}
            </a>{" "}
            (expires {new Date(res.expiry).toLocaleString()})
          </Typography>
        ))}
      </CardContent>
    </Card>
  );
};

/* ----------------- Statistics Page ------------------ */
const UrlStats = () => {
  const urls = getData("shortUrls") || [];

  return (
    <Card className="m-4">
      <CardContent>
        <Typography variant="h5">Statistics</Typography>
        {urls.map((url) => (
          <div key={url.id}>
            <Typography>
              Short:{" "}
              <a href={url.shortUrl} target="_blank" rel="noreferrer">
                {url.shortUrl}
              </a>
            </Typography>
            <Typography>Clicks: {url.clicks.length}</Typography>
            <Typography>
              Expiry: {new Date(url.expiry).toLocaleString()}
            </Typography>
            {url.clicks.map((c, i) => (
              <Typography key={i} variant="body2">
                - {c.time} | {c.source} | {c.location}
              </Typography>
            ))}
            <hr />
          </div>
        ))}
      </CardContent>
    </Card>
  );
};

/* ----------------- Redirect Handler ------------------ */
const RedirectHandler = () => {
  const { code } = useParams();
  const urls = getData("shortUrls") || [];

  useEffect(() => {
    const match = urls.find((u) => u.shortcode === code);
    if (match && new Date(match.expiry) > new Date()) {
      match.clicks.push({
        time: new Date().toISOString(),
        source: document.referrer || "direct",
        location: "Unknown",
      });
      saveData("shortUrls", urls);
      window.location.href = match.longUrl;
    } else {
      alert("Link expired or invalid");
    }
  }, [code, urls]);

  return <p>Redirecting...</p>;
};

/* ----------------- Main App ------------------ */
function App() {
  return (
    <Router>
      <AppBar position="static">
        <Toolbar>
          <Button color="inherit" component={Link} to="/">
            Shortener
          </Button>
          <Button color="inherit" component={Link} to="/stats">
            Statistics
          </Button>
        </Toolbar>
      </AppBar>
      <Routes>
        <Route path="/" element={<UrlShortener />} />
        <Route path="/stats" element={<UrlStats />} />
        <Route path="/:code" element={<RedirectHandler />} />
      </Routes>
    </Router>
  );
}

export default App;
