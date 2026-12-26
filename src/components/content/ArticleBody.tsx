import { Fragment } from 'react'
import type { ArticleBlock, ArticleText } from '../../types/content.ts'
import { ExpandableImage } from './ExpandableImage.tsx'

function Text({ value }: { value: string }) {
  const lines = value.split('\n')
  return (
    <>
      {lines.map((line, index) => (
        <Fragment key={index}>
          {index > 0 ? <br /> : null}
          {line}
        </Fragment>
      ))}
    </>
  )
}

const hasMarker = (text: string) => /^\s*(?:[-•*]|\d+\s*[./-])/.test(text)

function ListItem({ item }: { item: ArticleText }) {
  return (
    <li data-source-block={item.source}>
      {item.wordMarker ? <span className="article-word-marker">{item.wordMarker} </span> : null}
      <Text value={item.text} />
    </li>
  )
}

export function ArticleBody({ blocks }: { blocks: ArticleBlock[] }) {
  return (
    <div className="prose prose--structured">
      {blocks.map((block, index) => {
        switch (block.type) {
          case 'paragraph':
            return <p key={index} data-source-block={block.source}><Text value={block.text} /></p>
          case 'heading': {
            const Heading = block.level === 3 ? 'h3' : 'h2'
            return (
              <Heading key={index} data-source-block={block.source}>
                {block.wordMarker ? <span>{block.wordMarker} </span> : null}
                <Text value={block.text} />
              </Heading>
            )
          }
          case 'quote':
            return (
              <blockquote key={index} data-source-block={block.source}>
                <p><Text value={block.text} /></p>
              </blockquote>
            )
          case 'poetry':
            return (
              <p className="article-poetry" key={index}>
                {block.lines.map((line, lineIndex) => (
                  <Fragment key={line.source}>
                    {lineIndex > 0 ? <br /> : null}
                    <span data-source-block={line.source}><Text value={line.text} /></span>
                  </Fragment>
                ))}
              </p>
            )
          case 'list': {
            const List = block.ordered ? 'ol' : 'ul'
            const marked = block.items.some((item) => hasMarker(item.text) || item.wordMarker)
            return (
              <List key={index} className={marked ? 'article-list article-list--source' : 'article-list'}>
                {block.items.map((item) => <ListItem key={item.source} item={item} />)}
              </List>
            )
          }
          case 'image':
            return (
              <figure
                key={index}
                className={`article-inline-image article-inline-image--${block.image.kind}`}
              >
                <ExpandableImage
                  src={block.image.src}
                  alt={block.image.alt}
                  width={block.image.width}
                  height={block.image.height}
                  eager={index <= 2 && !blocks.slice(0, index).some((entry) => entry.type === 'image')}
                />
              </figure>
            )
        }
      })}
    </div>
  )
}
