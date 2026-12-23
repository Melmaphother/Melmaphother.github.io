# Daoyu Wang - Homepage

My personal academic homepage, featuring research interests, publications, projects, and experience. Supports English and Chinese, with light and dark themes.

Visit [melmaphother.com](https://melmaphother.com/).

More Works at `works/` contains Nanobanana Peel, TexPurify, and QRStamp, each in its own directory.

## Blog posts

Add each post to `blog/<slug>/` as `en.md`, `zh.md`, or both. Use YAML front matter for `title`, `date` (YYYY-MM-DD), and `summary`. Put images in the article’s `images/` folder and link to them with relative paths, such as `![Diagram](./images/diagram.png)`. To show a cover in the blog list, add a relative image path such as `cover: ./images/diagram.png`. Write inline math with `$...$` and display math with `$$...$$` on separate lines.

The site generates the listing and `/blog/<slug>/` from these sources. Match the date and any `draft` or `sample` flags in both language files. Drafts appear only in the dev server. Sample articles are served with `noindex`.

Posts with at least two level-two or level-three headings get a table of contents automatically.

Add an optional `keywords` list to an article's front matter to show those labels below its summary in the blog list.

Liquid Glass controls use [Liqui Design](https://github.com/leefanv/liqui-design) (`@liqui-design/glass`). The original homepage was based on [Minimal Academic Website](https://github.com/yuhui-zh15/Minimal-Academic-Website).
